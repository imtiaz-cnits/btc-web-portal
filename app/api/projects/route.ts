import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { v4 as uuidv4 } from "uuid";
import { authOptions } from "@/lib/authOptions";
import { checkSessionMenuAccess } from "@/lib/rbacServer";
import { logSessionActivity } from "@/lib/activityLogger";
import { uploadFile } from "@/lib/upload";
import {
  ProjectItem,
  readStoredProjects,
  writeStoredProjects,
} from "@/lib/projectsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projects = await readStoredProjects();
    return NextResponse.json({ success: true, projects });
  } catch (error) {
    console.error("Failed to load projects:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load projects." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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
    const formData = await request.formData();
    const title = String(formData.get("title") || "").trim();
    const tag = String(formData.get("tag") || "").trim();
    const duration = String(formData.get("duration") || "").trim();
    const imageFile = formData.get("image") as File | null;
    const fallbackImageUrl = String(formData.get("imageUrl") || "").trim();

    if (!title) {
      return NextResponse.json(
        { success: false, message: "Project title is required." },
        { status: 400 },
      );
    }
    if (!tag) {
      return NextResponse.json(
        { success: false, message: "Tag name is required." },
        { status: 400 },
      );
    }
    if (!duration) {
      return NextResponse.json(
        { success: false, message: "Project duration is required." },
        { status: 400 },
      );
    }

    let imagePath = fallbackImageUrl;
    if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
      const uploaded = await uploadFile(imageFile);
      if (!uploaded) {
        return NextResponse.json(
          { success: false, message: "Failed to upload project image." },
          { status: 500 },
        );
      }
      imagePath = uploaded;
    }

    if (!imagePath) {
      return NextResponse.json(
        { success: false, message: "Project image is required." },
        { status: 400 },
      );
    }

    const newProject: ProjectItem = {
      id: `proj-${uuidv4()}`,
      title,
      tag: tag.toUpperCase(),
      duration,
      image: imagePath,
      createdAt: new Date().toISOString(),
    };

    const existing = await readStoredProjects();
    // Prepend so the most recent project always appears as the 1st card
    const updated = [newProject, ...existing];
    const saved = await writeStoredProjects(updated);
    if (!saved) {
      return NextResponse.json(
        { success: false, message: "Could not save project to storage." },
        { status: 500 },
      );
    }

    await logSessionActivity(session, {
      action: "CREATE",
      module: "Projects",
      description: `Created project "${title}" (${tag.toUpperCase()}, Duration: ${duration})`,
    });

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      project: newProject,
      projects: updated,
    });
  } catch (error: any) {
    console.error("Failed to create project:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to create project." },
      { status: 500 },
    );
  }
}
