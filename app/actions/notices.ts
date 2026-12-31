"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { uploadFile, getProjectRoot } from "@/lib/upload";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import fs from "fs/promises";
import path from "path";
import { formatDateDhaka, isDateBeforeDhaka, parseDateSafe, parseLastSubmissionDateDhaka } from "@/lib/date";
import { normalizeNoticeTableData, serializeNoticeTableData } from "@/lib/tableEngine/normalizer";
import { DEFAULT_LIGHT_LTM_HEADER_BG, LIGHT_WINNER_CELL_BG } from "@/lib/tableColors";
import { getAllUserAccessControlsMap, getUserAccessControl } from "@/lib/rbacServer";
import { isStaffRole, normalizeAppRole } from "@/lib/rbacConfig";
import { logActivity } from "@/lib/activityLogger";
import { addNoticePreset } from "@/lib/noticePresetsStore";

async function resolveNoticeActor(session: any) {
  const sessionUser = session?.user as any;
  const userId = sessionUser?.id as string | undefined;
  let userName: string = sessionUser?.name || sessionUser?.email || "User";
  let userEmail: string = sessionUser?.email || "unknown@system";
  let accessRole: string = sessionUser?.isSuperAdmin
    ? "SUPER_ADMIN"
    : normalizeAppRole(sessionUser?.accessRole, sessionUser?.role);
  let isSuperAdmin = Boolean(sessionUser?.isSuperAdmin);

  if (userId) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, role: true },
      });
      if (dbUser) {
        userName = dbUser.name || userName;
        userEmail = dbUser.email || userEmail;
        const access = await getUserAccessControl(dbUser.id, dbUser.role);
        accessRole = access.isSuperAdmin ? "SUPER_ADMIN" : access.accessRole;
        isSuperAdmin = access.isSuperAdmin;
      }
    } catch {
      // Fallback to session values
    }
  }

  return {
    userId: userId || null,
    userName,
    userEmail,
    accessRole,
    isSuperAdmin,
    isStaff: isStaffRole(accessRole, isSuperAdmin),
  };
}

export async function createNotice(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { success: false, message: "Unauthorized. Please login again." };
  }

  let authorId: string | null = null;
  const sessionUserId = (session.user as any)?.id;

  // 1. Check if session user ID exists in the database
  if (sessionUserId) {
    const userExists = await prisma.user.findUnique({
      where: { id: sessionUserId },
      select: { id: true },
    });
    if (userExists) {
      authorId = userExists.id;
    }
  }

  // 2. If authorId not found by ID, try finding by session user email
  if (!authorId && session.user?.email) {
    const userByEmail = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (userByEmail) {
      authorId = userByEmail.id;
    }
  }

  // 3. Fallback to active ADMIN user or first available user in DB
  if (!authorId) {
    const adminUser = await prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true },
    });
    if (adminUser) {
      authorId = adminUser.id;
    } else {
      const anyUser = await prisma.user.findFirst({
        select: { id: true },
      });
      if (anyUser) {
        authorId = anyUser.id;
      }
    }
  }

  if (!authorId) {
    return { success: false, message: "No valid author found in the system. Please login or register an admin user." };
  }

  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const rawCategory = formData.get("category") as any;
  const status = formData.get("status") as any;
  const type = formData.get("type") as any;
  const category = type === "TEXT" && rawCategory === "OTM" ? "LTM" : rawCategory;
  const tableData = formData.get("tableData") as string;
  const year = formData.get("year") as string;
  const publishDate = formData.get("publishDate") as string;
  const lastDate = formData.get("lastDate") as string;
  const lotteryDate = formData.get("lotteryDate") as string;
  
  if (!title || !category) {
    return { success: false, message: "Title and Category are required." };
  }

  const actor = await resolveNoticeActor(session);
  if (actor.isStaff) {
    if (status === "active") {
      return {
        success: false,
        message: "Staff অ্যাকাউন্ট থেকে নোটিশ পাবলিশ বা শিডিউল করা যাবে না। অনুগ্রহ করে Draft হিসেবে সেভ করুন।",
      };
    }
    if (category === "LOTTERY_RESULT") {
      return {
        success: false,
        message: "Staff অ্যাকাউন্ট থেকে Lottery Winner নির্বাচন বা তৈরি করা যাবে না।",
      };
    }
  }

  if (lastDate && lotteryDate) {
    if (isDateBeforeDhaka(lotteryDate, lastDate)) {
      return { success: false, message: "Lottery Date cannot be before the Last Date of submission." };
    }
  }

  let filePath = null;
  const file = formData.get("file") as File;
  if (file && file.size > 0) {
    filePath = await uploadFile(file);
  }

  try {
    const parsedPublishDate = publishDate ? parseDateSafe(publishDate) : null;
    await prisma.notice.create({
      data: {
        title,
        content: content || null,
        type,
        tableData: tableData || null,
        year,
        category,
        status,
        publishDate: parsedPublishDate,
        lastDate: lastDate ? parseLastSubmissionDateDhaka(lastDate) : null,
        lotteryDate: lotteryDate ? parseDateSafe(lotteryDate) : null,
        authorId,
        filePath: filePath || null,
      },
    });

    // Guarantee newly created notice titles stay saved under their exact category preset
    try {
      const presetType =
        (type || "").toUpperCase() === "TEXT"
          ? "rich_title"
          : (category || "").toUpperCase() === "OTM"
            ? "otm_title"
            : "ltm_title";
      await addNoticePreset(presetType, title);
    } catch {
      // Non-fatal: notice creation succeeded
    }

    const isScheduledCreate = Boolean(
      status === "active" &&
      parsedPublishDate &&
      parsedPublishDate.getTime() > Date.now() + 60 * 1000
    );
    const createAction =
      status !== "active"
        ? "DRAFT"
        : isScheduledCreate
          ? "SCHEDULE"
          : "PUBLISH";

    await logActivity({
      userId: actor.userId,
      userName: actor.userName,
      userEmail: actor.userEmail,
      userRole: actor.accessRole,
      action: createAction,
      module: "EGP Notice",
      description:
        createAction === "DRAFT"
          ? `Saved new draft notice "${title}" (${category})`
          : createAction === "SCHEDULE"
            ? `Scheduled notice "${title}" (${category}) for ${formatDateDhaka(parsedPublishDate)}`
            : `Published new notice "${title}" (${category})`,
    });

    revalidatePath("/admin/egp-notices");
    revalidatePath("/");
    revalidatePath("/egp-notice");
    return { success: true, message: "Notice created successfully" };
  } catch (error: any) {
    console.error("Create notice error:", error);
    return { success: false, message: error?.message || "Failed to create notice" };
  }
}

export async function updateNotice(id: string, formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { success: false, message: "Unauthorized. Please login again." };
  }

  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const rawCategory = formData.get("category") as any;
  const status = formData.get("status") as any;
  const type = formData.get("type") as any;
  const category = type === "TEXT" && rawCategory === "OTM" ? "LTM" : rawCategory;
  const tableData = formData.get("tableData") as string;
  const year = formData.get("year") as string;
  const publishDate = formData.get("publishDate") as string;
  const lastDate = formData.get("lastDate") as string;
  const lotteryDate = formData.get("lotteryDate") as string;
  
  if (!title || !category) {
    return { success: false, message: "Title and Category are required." };
  }

  const actor = await resolveNoticeActor(session);
  const existingNotice = await prisma.notice.findUnique({
    where: { id },
    select: { title: true, status: true, category: true, publishDate: true },
  });

  if (actor.isStaff) {
    if (existingNotice && existingNotice.status !== "active" && status === "active") {
      return {
        success: false,
        message: "Staff অ্যাকাউন্ট থেকে ড্রাফট নোটিশ পাবলিশ বা শিডিউল করা যাবে না।",
      };
    }
    if (existingNotice && existingNotice.category !== "LOTTERY_RESULT" && category === "LOTTERY_RESULT") {
      return {
        success: false,
        message: "Staff অ্যাকাউন্ট থেকে Lottery Winner নির্বাচন বা পাবলিশ করা যাবে না।",
      };
    }
  }

  if (lastDate && lotteryDate) {
    if (isDateBeforeDhaka(lotteryDate, lastDate)) {
      return { success: false, message: "Lottery Date cannot be before the Last Date of submission." };
    }
  }

  // Handle file upload if a new one is provided
  let filePath = formData.get("existingFilePath") as string;
  const file = formData.get("file") as File;
  if (file && file.size > 0) {
    const newPath = await uploadFile(file);
    if (newPath) filePath = newPath;
  }

  const clearFile = formData.get("clearFile") as string;
  if (clearFile === "true") {
    filePath = "";
  }

  try {
    const parsedPublishDate = publishDate ? parseDateSafe(publishDate) : null;
    await prisma.notice.update({
      where: { id },
      data: {
        title,
        content: content || null,
        type,
        tableData: tableData || null,
        year,
        category,
        status,
        publishDate: parsedPublishDate,
        lastDate: lastDate ? parseLastSubmissionDateDhaka(lastDate) : null,
        lotteryDate: lotteryDate ? parseDateSafe(lotteryDate) : null,
        filePath: filePath || null,
      },
    });

    const isFuturePublish = Boolean(
      status === "active" &&
      parsedPublishDate &&
      parsedPublishDate.getTime() > Date.now() + 60 * 1000
    );
    const updateAction =
      existingNotice && existingNotice.status !== "active" && status === "active"
        ? isFuturePublish
          ? "SCHEDULE"
          : "PUBLISH"
        : existingNotice && existingNotice.status === "active" && status !== "active"
          ? "DRAFT"
          : isFuturePublish
            ? "SCHEDULE"
            : "EDIT";

    await logActivity({
      userId: actor.userId,
      userName: actor.userName,
      userEmail: actor.userEmail,
      userRole: actor.accessRole,
      action: updateAction,
      module: "EGP Notice",
      description:
        updateAction === "PUBLISH"
          ? `Published notice "${title}" (${category})`
          : updateAction === "SCHEDULE"
            ? `Scheduled notice "${title}" (${category}) for ${formatDateDhaka(parsedPublishDate)}`
            : updateAction === "DRAFT"
              ? `Moved notice "${title}" (${category}) to Draft`
              : `Edited notice "${title}" (${category})`,
    });

    revalidatePath("/admin/egp-notices");
    revalidatePath(`/egp-notice/${id}`);
    revalidatePath("/egp-notice");
    revalidatePath("/");
    return { success: true, message: "Notice updated successfully" };
  } catch (error: any) {
    console.error("Update notice error:", error);
    return { success: false, message: error?.message || "Failed to update notice" };
  }
}

export async function deleteNotice(id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { success: false, message: "Unauthorized." };
  }

  try {
    const actor = await resolveNoticeActor(session);
    const existing = await prisma.notice.findUnique({
      where: { id },
      select: { title: true, category: true },
    });
    await prisma.notice.delete({ where: { id } });

    await logActivity({
      userId: actor.userId,
      userName: actor.userName,
      userEmail: actor.userEmail,
      userRole: actor.accessRole,
      action: "DELETE",
      module: "EGP Notice",
      description: `Deleted notice "${existing?.title || id}"${existing?.category ? ` (${existing.category})` : ""}`,
    });

    revalidatePath("/admin/egp-notices");
    revalidatePath("/egp-notice");
    revalidatePath("/");
    return { success: true, message: "Notice deleted successfully" };
  } catch (error) {
    console.error("Delete notice error:", error);
    return { success: false, message: "Failed to delete notice" };
  }
}

export async function getNotices() {
  try {
    return await prisma.notice.findMany({
      orderBy: { createdAt: "desc" },
      include: { createdBy: { select: { name: true } } }
    });
  } catch (error) {
    console.error("Get notices error:", error);
    return [];
  }
}

export async function getNoticeById(id: string) {
  try {
    return await prisma.notice.findUnique({
      where: { id },
    });
  } catch (error) {
    console.error("Get notice by id error:", error);
    return null;
  }
}

export async function getRecentNotices() {
  try {
    return await prisma.notice.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        category: true,
        createdAt: true,
        type: true
      }
    });
  } catch (error) {
    console.error("Get recent notices error:", error);
    return [];
  }
}

export async function saveNoticeWinners(
  id: string,
  tableData: string,
  pdfBase64?: string,
  options?: { mode?: "publish" | "draft"; lotteryDate?: string }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { success: false, message: "Unauthorized. Please login again." };
  }

  const actor = await resolveNoticeActor(session);
  if (actor.isStaff) {
    return {
      success: false,
      message: "Staff অ্যাকাউন্ট থেকে উইনার নির্বাচন বা পাবলিশ করার অনুমতি নেই।",
    };
  }

  const mode = options?.mode === "draft" ? "draft" : "publish";
  const lotteryDateStr = (options?.lotteryDate || "").trim();

  try {
    const existing = await prisma.notice.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "Notice not found." };
    }

    if (mode === "draft") {
      await prisma.notice.update({
        where: { id },
        data: {
          tableData,
        },
      });

      await logActivity({
        userId: actor.userId,
        userName: actor.userName,
        userEmail: actor.userEmail,
        userRole: actor.accessRole,
        action: "WINNER_DRAFT",
        module: "EGP Notice",
        description: `Saved draft winner selection for "${existing.title}"`,
      });

      revalidatePath("/admin/egp-notices");
      revalidatePath(`/egp-notice/${id}`);
      return {
        success: true,
        message: "বিজয়ীর তালিকা ড্রাফট হিসেবে সেভ হয়েছে! নোটিশটি Pending ট্যাবে থাকবে এবং পরে বাকিগুলো যুক্ত করে পাবলিশ করতে পারবেন।",
      };
    }

    const nextLotteryDate = lotteryDateStr
      ? parseDateSafe(lotteryDateStr)
      : existing.lotteryDate || new Date();

    await prisma.notice.update({
      where: { id },
      data: {
        category: "LOTTERY_RESULT",
        tableData,
        filePath: null,
        lotteryDate: nextLotteryDate,
      },
    });

    await logActivity({
      userId: actor.userId,
      userName: actor.userName,
      userEmail: actor.userEmail,
      userRole: actor.accessRole,
      action: "WINNER_PUBLISH",
      module: "EGP Notice",
      description: `Published lottery winner result for "${existing.title}" (Lottery Date: ${formatDateDhaka(nextLotteryDate)})`,
    });

    revalidatePath("/admin/egp-notices");
    revalidatePath(`/egp-notice/${id}`);
    revalidatePath("/egp-notice");
    revalidatePath("/");
    return { success: true, message: "Winner list saved, and notice category updated to Lottery Result." };
  } catch (error: any) {
    console.error("Save notice winners error:", error);
    return { success: false, message: `Failed to save winners: ${error?.message || error}` };
  }
}

export async function saveFileNoticeWinners(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { success: false, message: "Unauthorized. Please login again." };
  }

  const actor = await resolveNoticeActor(session);
  if (actor.isStaff) {
    return {
      success: false,
      message: "Staff অ্যাকাউন্ট থেকে উইনার নির্বাচন বা পাবলিশ করার অনুমতি নেই।",
    };
  }

  const id = ((formData.get("id") as string) || "").trim();
  const mode = ((formData.get("mode") as string) || "publish").trim() === "draft" ? "draft" : "publish";
  const winnerMethod = ((formData.get("winnerMethod") as string) || "table").trim() === "pdf" ? "pdf" : "table";
  const lotteryDateStr = ((formData.get("lotteryDate") as string) || "").trim();
  const tableData = ((formData.get("tableData") as string) || "").trim();
  const winnerFile = formData.get("winnerFile") as File | null;

  if (!id) {
    return { success: false, message: "Invalid notice ID." };
  }

  try {
    const existing = await prisma.notice.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "Notice not found." };
    }

    // Mode A: Direct Winner PDF Upload (shows ONLY uploaded Winner PDF, no table)
    if (winnerMethod === "pdf") {
      let nextFilePath: string | null = null;

      if (winnerFile && winnerFile.size > 0) {
        const lowerName = (winnerFile.name || "").toLowerCase();
        const isPdfFile = lowerName.endsWith(".pdf") || winnerFile.type === "application/pdf";
        if (!isPdfFile) {
          return {
            success: false,
            message: "অনুগ্রহ করে শুধুমাত্র PDF ফাইল (.pdf) আপলোড করুন।",
          };
        }

        const uploadedPath = await uploadFile(winnerFile);
        if (!uploadedPath) {
          return {
            success: false,
            message: "PDF ফাইল আপলোড করা যায়নি। আবার চেষ্টা করুন।",
          };
        }
        nextFilePath = uploadedPath;
      } else if (existing.category === "LOTTERY_RESULT" && existing.filePath && !existing.tableData) {
        nextFilePath = existing.filePath;
      } else {
        return {
          success: false,
          message: "পাবলিশ করার জন্য অনুগ্রহ করে একটি Winner PDF ফাইল আপলোড করুন।",
        };
      }

      const nextLotteryDate = lotteryDateStr
        ? parseDateSafe(lotteryDateStr)
        : existing.lotteryDate || new Date();

      await prisma.notice.update({
        where: { id },
        data: {
          category: "LOTTERY_RESULT",
          type: "FILE",
          status: "active",
          filePath: nextFilePath,
          tableData: null,
          lotteryDate: nextLotteryDate,
        },
      });

      await logActivity({
        userId: actor.userId,
        userName: actor.userName,
        userEmail: actor.userEmail,
        userRole: actor.accessRole,
        action: "WINNER_PUBLISH",
        module: "EGP Notice",
        description: `Published Winner PDF file for "${existing.title}" (Lottery Date: ${formatDateDhaka(nextLotteryDate)})`,
      });

      revalidatePath("/admin/egp-notices");
      revalidatePath(`/egp-notice/${id}`);
      revalidatePath("/egp-notice");
      revalidatePath("/");

      return {
        success: true,
        message: "Winner PDF ফাইল সফলভাবে আপলোড ও Lottery Result-এ পাবলিশ হয়েছে!",
      };
    }

    // Mode B: Table Create Winner List Name (existing behavior unchanged)
    if (!tableData) {
      return { success: false, message: "কমপক্ষে একটি সারি ও বিজয়ীর তথ্য যুক্ত করুন।" };
    }

    if (mode === "draft") {
      await prisma.notice.update({
        where: { id },
        data: {
          tableData,
        },
      });

      await logActivity({
        userId: actor.userId,
        userName: actor.userName,
        userEmail: actor.userEmail,
        userRole: actor.accessRole,
        action: "WINNER_DRAFT",
        module: "EGP Notice",
        description: `Saved draft PDF winner table for "${existing.title}"`,
      });

      revalidatePath("/admin/egp-notices");
      revalidatePath(`/egp-notice/${id}`);
      return {
        success: true,
        message: "PDF নোটিশের বিজয়ী তালিকা ড্রাফট হিসেবে সেভ হয়েছে! নোটিশটি Pending ট্যাবে থাকবে।",
      };
    }

    const nextLotteryDate = lotteryDateStr
      ? parseDateSafe(lotteryDateStr)
      : existing.lotteryDate || new Date();

    // On Publish: convert PDF winner into pure Winner Table (remove old PDF filePath so only the print Winner Table displays)
    await prisma.notice.update({
      where: { id },
      data: {
        category: "LOTTERY_RESULT",
        type: "TABLE",
        status: "active",
        tableData,
        filePath: null,
        lotteryDate: nextLotteryDate,
      },
    });

    await logActivity({
      userId: actor.userId,
      userName: actor.userName,
      userEmail: actor.userEmail,
      userRole: actor.accessRole,
      action: "WINNER_PUBLISH",
      module: "EGP Notice",
      description: `Published PDF lottery winner result table for "${existing.title}" (Lottery Date: ${formatDateDhaka(nextLotteryDate)})`,
    });

    revalidatePath("/admin/egp-notices");
    revalidatePath(`/egp-notice/${id}`);
    revalidatePath("/egp-notice");
    revalidatePath("/");

    return {
      success: true,
      message: "PDF নোটিশের বিজয়ী তালিকা সফলভাবে সেভ ও Lottery Result-এ পাবলিশ হয়েছে!",
    };
  } catch (error: any) {
    console.error("Save file notice winners error:", error);
    return {
      success: false,
      message: `Failed to save PDF winners: ${error?.message || error}`,
    };
  }
}

export async function uploadNoticePdf(id: string, pdfBase64: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { success: false, message: "Unauthorized. Please login again." };
  }

  try {
    const buffer = Buffer.from(pdfBase64, "base64");
    const uploadDir = path.join(getProjectRoot(), "public", "assets", "pdf");
    await fs.mkdir(uploadDir, { recursive: true });
    const fileName = `${id}-details.pdf`;
    const fullPath = path.join(uploadDir, fileName);
    await fs.writeFile(fullPath, buffer);
    const filePath = `/api/files/assets/pdf/${fileName}`;
    
    await prisma.notice.update({
      where: { id },
      data: { filePath }
    });
    
    revalidatePath("/admin/egp-notices");
    revalidatePath(`/egp-notice/${id}`);
    revalidatePath("/egp-notice");
    revalidatePath("/");

    return { success: true, filePath };
  } catch (error: any) {
    console.error("Upload notice PDF error:", error);
    return { success: false, message: `Failed to upload PDF: ${error?.message || error}` };
  }
}

export async function getNoticeCountsByTitle() {
  try {
    const grouped = await prisma.notice.groupBy({
      by: ["title", "category", "type"],
      _count: {
        id: true,
      },
    });

    const countsMap: Record<string, number> = {};
    const ltmCountsMap: Record<string, number> = {};
    const otmCountsMap: Record<string, number> = {};
    const richCountsMap: Record<string, number> = {};

    grouped.forEach((item) => {
      if (!item.title) return;
      const cnt = item._count.id;
      countsMap[item.title] = (countsMap[item.title] || 0) + cnt;

      if ((item.type || "").toUpperCase() === "TEXT") {
        richCountsMap[item.title] = (richCountsMap[item.title] || 0) + cnt;
      } else if ((item.category || "").toUpperCase() === "OTM") {
        otmCountsMap[item.title] = (otmCountsMap[item.title] || 0) + cnt;
      } else {
        ltmCountsMap[item.title] = (ltmCountsMap[item.title] || 0) + cnt;
      }
    });

    return {
      success: true,
      counts: countsMap,
      ltmCounts: ltmCountsMap,
      otmCounts: otmCountsMap,
      richCounts: richCountsMap,
    };
  } catch (error) {
    console.error("Failed to get notice counts by title:", error);
    return {
      success: false,
      counts: {},
      ltmCounts: {},
      otmCounts: {},
      richCounts: {},
    };
  }
}

export async function getSystemEmailRecipients() {
  try {
    const session = await getServerSession(authOptions);
    const actor = session ? await resolveNoticeActor(session) : null;
    const [users, accessMap] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      getAllUserAccessControlsMap(),
    ]);

    const visibleUsers = actor?.isSuperAdmin
      ? users
      : users.filter((u) => {
          const rec = accessMap.get(u.id);
          return !rec?.isSuperAdmin && rec?.accessRole !== "SUPER_ADMIN";
        });

    return { success: true, users: visibleUsers };
  } catch (error: any) {
    console.error("Failed to fetch system emails:", error);
    return { success: false, users: [] };
  }
}
