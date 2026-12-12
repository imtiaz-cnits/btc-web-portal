import prisma from "@/lib/prisma";
import SingleNoticeClient from "./SingleNoticeClient";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { formatDateDhaka, isNoticeExpired } from "@/lib/date";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { LIVE_TOPBAR_NOTICES } from "@/lib/liveNoticeItems";
import { stripNoticeDepartmentTag } from "@/lib/noticeDisplay";
import { ensureLegacyNoticesFivePmOnce } from "@/lib/ensureDefaultSubmissionTime";

export const dynamic = "force-dynamic";
export const revalidate = 0; // Retrieve real-time data on every request

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}) {
  try {
    const notice = await prisma.notice.findUnique({
      where: { id: params.id },
    });
    if (!notice) return { title: "Notice Details | BTC Web Portal" };

    let officeName = "";
    let groupCount = 0;
    if (notice.tableData) {
      try {
        const parsed = JSON.parse(notice.tableData);
        let tables: any[] = [];
        if (parsed.version === "v2" && Array.isArray(parsed.tables)) {
          tables = parsed.tables;
        } else if (parsed.isPwdTemplate) {
          tables = [parsed];
        } else if (parsed.headers && parsed.rows) {
          tables = [parsed];
        }
        if (tables.length > 0) {
          officeName = tables[0].officeName || "";
          groupCount = tables.reduce((acc: number, t: any) => acc + (t.rows?.length || 0), 0);
        }
      } catch (_) {}
    }

    const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    const toBengaliDigits = (numStr: string | number) => numStr.toString().replace(/\d/g, (d) => bengaliDigits[parseInt(d)]);
    const groupStr = groupCount > 0 ? `${toBengaliDigits(groupCount)} গ্রুপ | ` : "";
    const cleanMetaName = stripNoticeDepartmentTag(officeName || notice.title);
    const metaTitle = `টেন্ডার নোটিশ | ${groupStr}${cleanMetaName}${notice.lastDate ? ` শেষ তারিখ: ${formatDateDhaka(notice.lastDate)}` : ""}`;
    const plainContentSnippet = notice.content
      ? notice.content
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 160)
      : "";
    const metaDesc = plainContentSnippet
      ? `${cleanMetaName} — ${plainContentSnippet}`
      : `${cleanMetaName}${notice.lastDate ? ` - শেষ তারিখ: ${formatDateDhaka(notice.lastDate)}` : ""}`;

    return {
      title: metaTitle,
      description: metaDesc,
      openGraph: {
        title: metaTitle,
        description: metaDesc,
        type: "article",
        images: ["/images/logo.png"],
      },
      twitter: {
        card: "summary_large_image",
        title: metaTitle,
        description: metaDesc,
        images: ["/images/logo.png"],
      },
    };
  } catch {
    return { title: "Notice Details | BTC Web Portal" };
  }
}

const categoryMap: Record<string, string> = {
  LTM: "LTM",
  OTM: "OTM",
  LOTTERY_PENDING: "Lottery Pending",
  LOTTERY_RESULT: "Lottery Result",
};

export default async function PublicSingleNoticePage({
  params,
}: {
  params: { id: string };
}) {
  await ensureLegacyNoticesFivePmOnce();
  let notice: any = null;
  try {
    notice = await prisma.notice.findUnique({
      where: { id: params.id },
    });
  } catch (error) {
    console.error("Failed to fetch notice in PublicSingleNoticePage:", error);
  }

  const session = await getServerSession(authOptions);
  const isAdminSession = Boolean(session?.user);
  const isFutureScheduled = Boolean(
    notice?.publishDate &&
      new Date(notice.publishDate).getTime() > Date.now() + 5 * 60 * 1000,
  );

  if (
    !notice ||
    (!isAdminSession && (notice.status !== "active" || isFutureScheduled))
  ) {
    notFound();
  }

  let formattedPublishDate = "N/A";
  if (notice.publishDate) {
    formattedPublishDate = formatDateDhaka(notice.publishDate);
  } else if (notice.createdAt) {
    formattedPublishDate = formatDateDhaka(notice.createdAt);
  }

  const formattedLastDate = formatDateDhaka(notice.lastDate);

  let formattedLotteryDate = "";
  if (notice.lotteryDate) {
    formattedLotteryDate = formatDateDhaka(notice.lotteryDate);
  }

  const isExpired = isNoticeExpired(notice.lastDate);
  const finalCategory =
    notice.type === "TEXT"
      ? "LTM"
      : isExpired &&
          notice.category !== "LOTTERY_RESULT" &&
          notice.category !== "OTM"
        ? "LOTTERY_PENDING"
        : notice.category;

  // Hide unpublished draft winner table on FILE notices until published as LOTTERY_RESULT
  const publicTableData =
    notice.type === "FILE" && finalCategory !== "LOTTERY_RESULT"
      ? null
      : notice.tableData;

  const mappedNotice = {
    id: notice.id,
    title: notice.title,
    category: categoryMap[finalCategory] || "LTM",
    publishDate: formattedPublishDate,
    lastDate: formattedLastDate,
    lotteryDate: formattedLotteryDate,
    date: formattedLastDate || formattedPublishDate, // backward compatibility fallback for date field
    type: notice.type,
    content: notice.content,
    tableData: publicTableData,
    filePath: resolveNoticeFileUrl(notice.filePath) || null,
    year: notice.year || "",
  };

  // Check if there is ACTUALLY a valid parsed table in publicTableData
  let parsedTablesCount = 0;
  if (publicTableData) {
    try {
      const parsed = JSON.parse(publicTableData);
      if ((parsed.version === "v3" || parsed.version === "v2") && Array.isArray(parsed.tables)) {
        parsedTablesCount = parsed.tables.length;
      } else if (parsed.isPwdTemplate) {
        parsedTablesCount = 1;
      } else if (parsed.headers && parsed.rows) {
        parsedTablesCount = 1;
      }
    } catch (e) {
      // Not a valid JSON or empty
    }
  }

  const isTableNotice =
    notice.type === "TABLE" ||
    (parsedTablesCount > 0 && !(notice.type === "FILE" && Boolean(notice.filePath)));

  if (isTableNotice) {
    // For table notices, render full screen directly with absolutely no headers, top-notice bars, or footers
    return <SingleNoticeClient notice={mappedNotice} />;
  }

  // For standard notices (file, text, images), render wrapped inside the standard website layout natively
  return (
    <div className="website-layout">
      <Navbar initialNotices={LIVE_TOPBAR_NOTICES} />
      <main className="main">
        <SingleNoticeClient notice={mappedNotice} />
      </main>
      <Footer />
    </div>
  );
}
