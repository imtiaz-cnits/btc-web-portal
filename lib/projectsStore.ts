import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import { getProjectRoot } from "@/lib/upload";

export interface ProjectItem {
  id: string;
  title: string;
  tag: string;
  duration: string;
  image: string;
  createdAt: string;
}

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: "default-project-1",
    title: "West End Business Center, Dhaka",
    tag: "SHOPPING MALL",
    duration: "2023-2024",
    image: "default:project-img1",
    createdAt: "2024-09-09T00:00:00.000Z",
  },
  {
    id: "default-project-2",
    title: "UNIVERSITY OF CONNECTICUL, Sylhet",
    tag: "EDUCATIONAL INSTITUTE",
    duration: "2023-2024",
    image: "default:project-img2",
    createdAt: "2024-09-08T00:00:00.000Z",
  },
  {
    id: "default-project-3",
    title: "VIVALA MENSION, SYLHET",
    tag: "HOME",
    duration: "2023-2024",
    image: "default:project-img3",
    createdAt: "2024-09-07T00:00:00.000Z",
  },
  {
    id: "default-project-4",
    title: "CENTER OF ROYAL, Dhaka",
    tag: "OFFICE",
    duration: "2022-2023",
    image: "default:project-img4",
    createdAt: "2024-09-06T00:00:00.000Z",
  },
  {
    id: "default-project-5",
    title: "ABDALI MALL, RAJSHAHI",
    tag: "SHOPPING MALL",
    duration: "2023-2024",
    image: "default:project-img5",
    createdAt: "2024-09-05T00:00:00.000Z",
  },
  {
    id: "default-project-6",
    title: "FINHA HOSPITAL, Dhaka",
    tag: "HOSPITAL",
    duration: "2023-2024",
    image: "default:project-img6",
    createdAt: "2024-09-04T00:00:00.000Z",
  },
  {
    id: "default-project-7",
    title: "ALEXA COMPLAX, RAJSHAHI",
    tag: "COMMERCIAL",
    duration: "2023-2024",
    image: "default:project-img7",
    createdAt: "2024-09-03T00:00:00.000Z",
  },
  {
    id: "default-project-8",
    title: "ORIENT STADIUM, RONGPUR",
    tag: "COMMERCIAL",
    duration: "2023-2024",
    image: "default:project-img8",
    createdAt: "2024-09-02T00:00:00.000Z",
  },
  {
    id: "default-project-9",
    title: "AURA VILLA, Dhaka",
    tag: "HOME",
    duration: "2023-2024",
    image: "default:project-img9",
    createdAt: "2024-09-01T00:00:00.000Z",
  },
];

export function getProjectsFilePath(): string {
  return path.join(getProjectRoot(), "data", "projects.json");
}

function sanitizeProject(raw: any): ProjectItem | null {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || "").trim();
  const title = String(raw.title || "").trim();
  const tag = String(raw.tag || raw.category || "").trim();
  const duration = String(raw.duration || "").trim();
  const image = String(raw.image || "").trim();
  const createdAt = String(raw.createdAt || new Date().toISOString());
  if (!id || !title || !image) return null;
  return {
    id,
    title,
    tag: tag || "PROJECT",
    duration: duration || "2024-2025",
    image,
    createdAt,
  };
}

export async function readStoredProjects(): Promise<ProjectItem[]> {
  const filePath = getProjectsFilePath();
  try {
    const raw = await readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .map(sanitizeProject)
        .filter((item): item is ProjectItem => item !== null);
      return cleaned;
    }
  } catch {
    try {
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(
        filePath,
        JSON.stringify(DEFAULT_PROJECTS, null, 2),
        "utf-8",
      );
    } catch {
      // Non-fatal if filesystem is read-only
    }
  }
  return DEFAULT_PROJECTS;
}

export async function writeStoredProjects(
  projects: ProjectItem[],
): Promise<boolean> {
  const filePath = getProjectsFilePath();
  try {
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(projects, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Failed to save projects.json:", err);
    return false;
  }
}
