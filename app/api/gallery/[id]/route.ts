import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/authOptions";
import { checkSessionMenuAccess } from "@/lib/rbacServer";
import { logSessionActivity } from "@/lib/activityLogger";
import {
  deleteGalleryItem,
  optimizeAndSaveGalleryImage,
  removeGalleryUploadedFile,
  updateGalleryItem,
} from "@/lib/galleryStore";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const MAX_GALLERY_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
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
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Gallery item ID is required." },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    const formData = await request.formData();
    const title = String(formData.get("title") || "").trim();
    const titleBn = String(formData.get("titleBn") || "").trim();
    const tag = String(formData.get("tag") || "").trim();
    const tagBn = String(formData.get("tagBn") || "").trim();
    const galleryDate = String(formData.get("galleryDate") || "").trim();
    const imageFile = formData.get("image") as File | null;

    let optimizedInfo: {
      imageUrl: string;
      originalBytes: number;
      optimizedBytes: number;
    } | null = null;

    if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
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
      optimizedInfo = await optimizeAndSaveGalleryImage(imageFile);
    }

    const result = await updateGalleryItem(id, {
      title,
      titleBn,
      tag: tag.toUpperCase(),
      tagBn,
      galleryDate,
      image: optimizedInfo?.imageUrl,
    });

    if (!result.found || !result.data) {
      if (optimizedInfo?.imageUrl) {
        await removeGalleryUploadedFile(optimizedInfo.imageUrl);
      }
      return NextResponse.json(
        { success: false, message: "Gallery item not found." },
        { status: 404, headers: NO_CACHE_HEADERS },
      );
    }

    if (result.oldImageToRemove) {
      await removeGalleryUploadedFile(result.oldImageToRemove);
    }

    await logSessionActivity(session, {
      action: "EDIT",
      module: "Gallery",
      description: `Updated gallery item "${title || titleBn || id}"${
        galleryDate ? ` (Date: ${galleryDate})` : ""
      }`,
    });

    revalidatePath("/about");

    return NextResponse.json(
      {
        success: true,
        settings: result.data.settings,
        items: result.data.items,
        optimization: optimizedInfo
          ? {
              originalBytes: optimizedInfo.originalBytes,
              optimizedBytes: optimizedInfo.optimizedBytes,
            }
          : undefined,
      },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (error: any) {
    console.error("Failed to update gallery item:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to update gallery item.",
      },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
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
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Gallery item ID is required." },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    const result = await deleteGalleryItem(id);
    if (!result.deleted || !result.data) {
      return NextResponse.json(
        { success: false, message: "Gallery item not found." },
        { status: 404, headers: NO_CACHE_HEADERS },
      );
    }

    await logSessionActivity(session, {
      action: "DELETE",
      module: "Gallery",
      description: `Deleted gallery item "${result.deletedItem?.title || id}"`,
    });

    revalidatePath("/about");

    return NextResponse.json(
      {
        success: true,
        settings: result.data.settings,
        items: result.data.items,
      },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (error: any) {
    console.error("Failed to delete gallery item:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to delete gallery item.",
      },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}
