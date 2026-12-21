import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/authOptions";
import { checkSessionMenuAccess } from "@/lib/rbacServer";
import { logSessionActivity } from "@/lib/activityLogger";
import {
  createGalleryItem,
  optimizeAndSaveGalleryImage,
  readStoredGallery,
  updateGallerySettings,
} from "@/lib/galleryStore";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const MAX_GALLERY_FILE_BYTES = 10 * 1024 * 1024; // 10 MB raw upload cap (optimized to WebP via sharp)

export async function GET() {
  try {
    const data = await readStoredGallery();
    return NextResponse.json(
      { success: true, settings: data.settings, items: data.items },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (error) {
    console.error("Failed to load gallery:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load gallery." },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401, headers: NO_CACHE_HEADERS },
    );
  }

  const menuAccess = await checkSessionMenuAccess(session, "gallery");
  if (!menuAccess.allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden: No access to Gallery menu." },
      { status: 403, headers: NO_CACHE_HEADERS },
    );
  }

  try {
    const formData = await request.formData();
    const title = String(formData.get("title") || "").trim();
    const titleBn = String(formData.get("titleBn") || "").trim();
    const tag = String(formData.get("tag") || "").trim();
    const tagBn = String(formData.get("tagBn") || "").trim();
    const galleryDate = String(formData.get("galleryDate") || "").trim();
    const imageFile = formData.get("image") as File | null;

    if (!imageFile || typeof imageFile === "string" || imageFile.size === 0) {
      return NextResponse.json(
        { success: false, message: "Please select an image file." },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    if (!imageFile.type.startsWith("image/")) {
      return NextResponse.json(
        {
          success: false,
          message: "Only image files (JPG, PNG, WEBP, GIF, AVIF) are supported.",
        },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    if (imageFile.size > MAX_GALLERY_FILE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: "Image size exceeds the 10 MB upload limit.",
        },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    const optimized = await optimizeAndSaveGalleryImage(imageFile);

    const data = await createGalleryItem({
      title,
      titleBn,
      tag: tag.toUpperCase(),
      tagBn,
      galleryDate,
      image: optimized.imageUrl,
    });

    await logSessionActivity(session, {
      action: "CREATE",
      module: "Gallery",
      description: `Added gallery image "${title || titleBn || "Untitled"}"${
        tag || tagBn ? ` (${tag.toUpperCase() || tagBn})` : ""
      }${galleryDate ? ` — Date: ${galleryDate}` : ""}`,
    });

    revalidatePath("/about");

    return NextResponse.json(
      {
        success: true,
        settings: data.settings,
        items: data.items,
        optimization: {
          originalBytes: optimized.originalBytes,
          optimizedBytes: optimized.optimizedBytes,
        },
      },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (error: any) {
    console.error("Failed to add gallery image:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to add gallery image.",
      },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401, headers: NO_CACHE_HEADERS },
    );
  }

  const menuAccess = await checkSessionMenuAccess(session, "gallery");
  if (!menuAccess.allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden: No access to Gallery menu." },
      { status: 403, headers: NO_CACHE_HEADERS },
    );
  }

  try {
    const body = await request.json();
    const tagBn = String(body?.tagBn || "").trim();
    const tagEn = String(body?.tagEn || "").trim();
    const titleBn = String(body?.titleBn || "").trim();
    const titleEn = String(body?.titleEn || "").trim();

    if (!tagBn && !tagEn) {
      return NextResponse.json(
        { success: false, message: "Section tag is required." },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    if (!titleBn && !titleEn) {
      return NextResponse.json(
        { success: false, message: "Section title is required." },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    const updatedSettings = await updateGallerySettings({
      tagBn: tagBn || tagEn,
      tagEn: tagEn || tagBn,
      titleBn: titleBn || titleEn,
      titleEn: titleEn || titleBn,
    });

    await logSessionActivity(session, {
      action: "EDIT",
      module: "Gallery",
      description: `Updated gallery section heading ("${updatedSettings.tagBn}" / "${updatedSettings.titleBn}")`,
    });

    revalidatePath("/about");

    return NextResponse.json(
      { success: true, settings: updatedSettings },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (error: any) {
    console.error("Failed to update gallery settings:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to update gallery settings.",
      },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}
