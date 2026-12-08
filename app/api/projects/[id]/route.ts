import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/authOptions";
import { checkSessionMenuAccess } from "@/lib/rbacServer";
import { logSessionActivity } from "@/lib/activityLogger";
import { uploadFile } from "@/lib/upload";
import { readStoredProjects, writeStoredProjects } from "@/lib/projectsStore";

export const dynamic = "force-dynamic";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  const menuAccess = await checkSessionMenuAccess(session, "projects");
  if (!menuAccess.allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden: No access to Projects menu." },
      { status: 403 },
    );
  }

  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Project ID is required." },
        { status: 400 },
      );
    }

    const existing = await readStoredProjects();
    const targetIdx = existing.findIndex((p) => p.id === id);
    if (targetIdx === -1) {
      return NextResponse.json(
        { success: false, message: "Project not found." },
        { status: 404 },
      );
    }

    const formData = await request.formData();
    const title = String(formData.get("title") || "").trim();
    const tag = String(formData.get("tag") || "").trim();
    const duration = String(formData.get("duration") || "").trim();
    const imageFile = formData.get("image") as File | null;

    if (!title || !tag || !duration) {
      return NextResponse.json(
        { success: false, message: "Title, tag name, and duration are required." },
        { status: 400 },
      );
    }

    let nextImage = existing[targetIdx].image;
    if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
      const uploaded = await uploadFile(imageFile);
      if (!uploaded) {
        return NextResponse.json(
          { success: false, message: "Failed to upload project image." },
          { status: 500 },
        );
      }
      nextImage = uploaded;
    }

    const updatedProject = {
      ...existing[targetIdx],
      title,
      tag: tag.toUpperCase(),
      duration,
      image: nextImage,
    };

    const updatedList = [...existing];
    updatedList[targetIdx] = updatedProject;

    const saved = await writeStoredProjects(updatedList);
    if (!saved) {
      return NextResponse.json(
        { success: false, message: "Failed to save updated project." },
        { status: 500 },
      );
    }

    await logSessionActivity(session, {
      action: "EDIT",
      module: "Projects",
      description: `Updated project "${title}" (${tag.toUpperCase()}, Duration: ${duration})`,
    });

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      project: updatedProject,
      projects: updatedList,
    });
  } catch (error: any) {
    console.error("Failed to update project:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to update project." },
      { status: 500 },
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
      { status: 401 },
    );
  }

  const menuAccess = await checkSessionMenuAccess(session, "projects");
  if (!menuAccess.allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden: No access to Projects menu." },
      { status: 403 },
    );
  }

  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Project ID is required." },
        { status: 400 },
      );
    }

    const existing = await readStoredProjects();
    const targetProject = existing.find((p) => p.id === id);
    const filtered = existing.filter((p) => p.id !== id);
    if (filtered.length === existing.length) {
      return NextResponse.json(
        { success: false, message: "Project not found." },
        { status: 404 },
      );
    }

    const saved = await writeStoredProjects(filtered);
    if (!saved) {
      return NextResponse.json(
        { success: false, message: "Failed to delete project." },
        { status: 500 },
      );
    }

    await logSessionActivity(session, {
      action: "DELETE",
      module: "Projects",
      description: `Deleted project "${targetProject?.title || id}"`,
    });

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      projects: filtered,
    });
  } catch (error: any) {
    console.error("Failed to delete project:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to delete project." },
      { status: 500 },
    );
  }
}
