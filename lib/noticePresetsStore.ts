import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import { getProjectRoot } from "@/lib/upload";

export const DEFAULT_NOTICE_TITLE_OPTIONS: string[] = [
  "গণপূর্ত বিভাগ, পাবনা। (PWD)",
  "স্থানীয় সরকার প্রকৌশল অধিদপ্তর, পাবনা। (LGED)",
  "সড়ক ও জনপথ বিভাগ, পাবনা। (RHD)",
  "বাংলাদেশ কৃষি উন্নয়ন কর্পোরেশন, পাবনা। (BADC)",
  "পানি উন্নয়ন বোর্ড, পাবনা। (BWDB)",
  "পাবনা পৌরসভা, পাবনা",
  "শিক্ষা প্রকৌশল অধিদপ্তর, পাবনা। (EED)",
  "স্বাস্থ্য প্রকৌশল অধিদপ্তর, পাবনা। (HED)",
  "জনস্বাস্থ্য প্রকৌশল অধিদপ্তর, পাবনা। (DPHE)",
];

export const DEFAULT_NOTICE_SUBTITLE_OPTIONS: string[] = [
  "Public Works Department, Pabna (PWD)",
  "Local Government Engineering Department, Pabna (LGED)",
  "Roads and Highways Department, Pabna (RHD)",
  "Bangladesh Agricultural Development Corporation, Pabna (BADC)",
  "Bangladesh Water Development Board, Pabna (BWDB)",
  "Pabna Pourashava, Pabna",
  "Education Engineering Department, Pabna (EED)",
  "Health Engineering Department, Pabna (HED)",
  "Department of Public Health Engineering, Pabna (DPHE)",
];

export interface StoredNoticePresets {
  titleOptions: string[];
  subTitleOptions: string[];
}

export function getNoticePresetsFilePath(): string {
  return path.join(getProjectRoot(), "data", "notice-presets.json");
}

function sanitizeOptionList(list: unknown, fallback: string[]): string[] {
  if (!Array.isArray(list)) return [...fallback];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }
  return cleaned;
}

export async function readStoredNoticePresets(): Promise<StoredNoticePresets> {
  const filePath = getNoticePresetsFilePath();
  try {
    const raw = await readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      titleOptions: sanitizeOptionList(
        parsed?.titleOptions,
        DEFAULT_NOTICE_TITLE_OPTIONS,
      ),
      subTitleOptions: sanitizeOptionList(
        parsed?.subTitleOptions,
        DEFAULT_NOTICE_SUBTITLE_OPTIONS,
      ),
    };
  } catch {
    const initial: StoredNoticePresets = {
      titleOptions: [...DEFAULT_NOTICE_TITLE_OPTIONS],
      subTitleOptions: [...DEFAULT_NOTICE_SUBTITLE_OPTIONS],
    };
    try {
      await writeStoredNoticePresets(initial);
    } catch {
      // ignore initial write error
    }
    return initial;
  }
}

export async function writeStoredNoticePresets(
  presets: StoredNoticePresets,
): Promise<StoredNoticePresets> {
  const filePath = getNoticePresetsFilePath();
  const dir = path.dirname(filePath);
  await mkdir(dir, { recursive: true });

  const normalized: StoredNoticePresets = {
    titleOptions: sanitizeOptionList(
      presets.titleOptions,
      DEFAULT_NOTICE_TITLE_OPTIONS,
    ),
    subTitleOptions: sanitizeOptionList(
      presets.subTitleOptions,
      DEFAULT_NOTICE_SUBTITLE_OPTIONS,
    ),
  };

  await writeFile(filePath, JSON.stringify(normalized, null, 2), "utf-8");
  return normalized;
}
