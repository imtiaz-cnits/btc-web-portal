import { readFile } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import prisma from "@/lib/prisma";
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

export type NoticePresetType = "title" | "subtitle" | "rich_title";

export interface StoredNoticePresets {
  titleOptions: string[];
  subTitleOptions: string[];
  richTitleOptions: string[];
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

async function readLegacyJsonPresets(): Promise<StoredNoticePresets | null> {
  try {
    const raw = await readFile(getNoticePresetsFilePath(), "utf-8");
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
      richTitleOptions: sanitizeOptionList(parsed?.richTitleOptions, []),
    };
  } catch {
    return null;
  }
}

let presetsTableReadyPromise: Promise<void> | null = null;

/**
 * Auto-creates MySQL tables `notice_presets` and `notice_presets_meta` on first use
 * (no manual Prisma schema migration needed when deploying to live servers).
 * Persists permanently in the MySQL database so presets never auto-remove on deploy
 * and stay live-synced across all dashboard users.
 */
async function ensureNoticePresetsTables(): Promise<void> {
  if (!presetsTableReadyPromise) {
    presetsTableReadyPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS notice_presets (
          id VARCHAR(64) NOT NULL PRIMARY KEY,
          type VARCHAR(16) NOT NULL,
          value VARCHAR(500) NOT NULL,
          sortOrder INT NOT NULL DEFAULT 0,
          createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          INDEX idx_notice_presets_type_order (type, sortOrder, createdAt)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS notice_presets_meta (
          id INT NOT NULL PRIMARY KEY,
          seeded TINYINT(1) NOT NULL DEFAULT 0,
          seededAt DATETIME(3) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      const metaRows = await prisma.$queryRaw<
        Array<{ id: number; seeded: number | boolean }>
      >`SELECT id, seeded FROM notice_presets_meta WHERE id = 1 LIMIT 1`;

      const alreadySeeded = metaRows.length > 0 && Boolean(metaRows[0].seeded);

      if (!alreadySeeded) {
        const countRows = await prisma.$queryRaw<Array<{ cnt: bigint | number }>>`
          SELECT COUNT(*) AS cnt FROM notice_presets
        `;
        const existingCount = Number(countRows[0]?.cnt || 0);

        if (existingCount === 0) {
          const legacy = await readLegacyJsonPresets();
          const seedTitles =
            legacy?.titleOptions && legacy.titleOptions.length > 0
              ? legacy.titleOptions
              : DEFAULT_NOTICE_TITLE_OPTIONS;
          const seedSubs =
            legacy?.subTitleOptions && legacy.subTitleOptions.length > 0
              ? legacy.subTitleOptions
              : DEFAULT_NOTICE_SUBTITLE_OPTIONS;

          for (let i = 0; i < seedTitles.length; i++) {
            const val = seedTitles[i].trim();
            if (!val) continue;
            await prisma.$executeRaw`
              INSERT INTO notice_presets (id, type, value, sortOrder)
              VALUES (${uuidv4()}, ${"title"}, ${val}, ${i})
            `;
          }

          for (let i = 0; i < seedSubs.length; i++) {
            const val = seedSubs[i].trim();
            if (!val) continue;
            await prisma.$executeRaw`
              INSERT INTO notice_presets (id, type, value, sortOrder)
              VALUES (${uuidv4()}, ${"subtitle"}, ${val}, ${i})
            `;
          }
        }

        await prisma.$executeRaw`
          INSERT INTO notice_presets_meta (id, seeded, seededAt)
          VALUES (1, 1, NOW(3))
          ON DUPLICATE KEY UPDATE seeded = 1, seededAt = COALESCE(seededAt, NOW(3))
        `;
      }
    })().catch((err) => {
      presetsTableReadyPromise = null;
      throw err;
    });
  }

  await presetsTableReadyPromise;
}

export async function readStoredNoticePresets(): Promise<StoredNoticePresets> {
  await ensureNoticePresetsTables();

  const rows = await prisma.$queryRaw<
    Array<{ id: string; type: string; value: string; sortOrder: number }>
  >`
    SELECT id, type, value, sortOrder
    FROM notice_presets
    ORDER BY sortOrder ASC, createdAt DESC
  `;

  const titleOptions: string[] = [];
  const subTitleOptions: string[] = [];
  const richTitleOptions: string[] = [];
  const seenTitle = new Set<string>();
  const seenSub = new Set<string>();
  const seenRichTitle = new Set<string>();

  for (const row of rows) {
    const trimmed = String(row.value || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (row.type === "subtitle") {
      if (!seenSub.has(key)) {
        seenSub.add(key);
        subTitleOptions.push(trimmed);
      }
    } else if (row.type === "rich_title") {
      if (!seenRichTitle.has(key)) {
        seenRichTitle.add(key);
        richTitleOptions.push(trimmed);
      }
    } else {
      if (!seenTitle.has(key)) {
        seenTitle.add(key);
        titleOptions.push(trimmed);
      }
    }
  }

  return { titleOptions, subTitleOptions, richTitleOptions };
}

export async function addNoticePreset(
  type: NoticePresetType,
  rawValue: string,
): Promise<StoredNoticePresets> {
  await ensureNoticePresetsTables();
  const value = rawValue.trim();
  if (!value) {
    return readStoredNoticePresets();
  }

  const existing = await prisma.$queryRaw<Array<{ id: string; value: string }>>`
    SELECT id, value FROM notice_presets WHERE type = ${type}
  `;

  const alreadyExists = existing.some(
    (r) => String(r.value || "").trim().toLowerCase() === value.toLowerCase(),
  );

  if (!alreadyExists) {
    const minRows = await prisma.$queryRaw<Array<{ minOrder: number | null }>>`
      SELECT MIN(sortOrder) AS minOrder FROM notice_presets WHERE type = ${type}
    `;
    const nextOrder =
      minRows[0]?.minOrder !== null && minRows[0]?.minOrder !== undefined
        ? Number(minRows[0].minOrder) - 1
        : 0;

    await prisma.$executeRaw`
      INSERT INTO notice_presets (id, type, value, sortOrder)
      VALUES (${uuidv4()}, ${type}, ${value}, ${nextOrder})
    `;
  }

  return readStoredNoticePresets();
}

export async function editNoticePreset(
  type: NoticePresetType,
  rawOldValue: string,
  rawNewValue: string,
): Promise<{
  ok: boolean;
  status?: number;
  message?: string;
  presets?: StoredNoticePresets;
}> {
  await ensureNoticePresetsTables();
  const oldValue = rawOldValue.trim();
  const newValue = rawNewValue.trim();

  if (!oldValue || !newValue) {
    return {
      ok: false,
      status: 400,
      message: "Both old and new values are required.",
    };
  }

  const rows = await prisma.$queryRaw<Array<{ id: string; value: string }>>`
    SELECT id, value FROM notice_presets WHERE type = ${type}
  `;

  const targetRow = rows.find((r) => String(r.value || "").trim() === oldValue);
  if (!targetRow) {
    return { ok: false, status: 404, message: "Option not found." };
  }

  const hasDuplicate = rows.some(
    (r) =>
      r.id !== targetRow.id &&
      String(r.value || "").trim().toLowerCase() === newValue.toLowerCase(),
  );
  if (hasDuplicate) {
    return {
      ok: false,
      status: 400,
      message: "এই অপশনটি ইতিমধ্যে তালিকায় আছে।",
    };
  }

  await prisma.$executeRaw`
    UPDATE notice_presets
    SET value = ${newValue}, updatedAt = NOW(3)
    WHERE id = ${targetRow.id}
  `;

  return { ok: true, presets: await readStoredNoticePresets() };
}

export async function deleteNoticePreset(
  type: NoticePresetType,
  rawValue: string,
): Promise<StoredNoticePresets> {
  await ensureNoticePresetsTables();
  const value = rawValue.trim();
  if (!value) {
    return readStoredNoticePresets();
  }

  const rows = await prisma.$queryRaw<Array<{ id: string; value: string }>>`
    SELECT id, value FROM notice_presets WHERE type = ${type}
  `;

  const matchingIds = rows
    .filter((r) => String(r.value || "").trim() === value)
    .map((r) => r.id);

  for (const id of matchingIds) {
    await prisma.$executeRaw`DELETE FROM notice_presets WHERE id = ${id}`;
  }

  return readStoredNoticePresets();
}

export async function writeStoredNoticePresets(
  presets: StoredNoticePresets,
): Promise<StoredNoticePresets> {
  await ensureNoticePresetsTables();

  const normalized: StoredNoticePresets = {
    titleOptions: sanitizeOptionList(
      presets.titleOptions,
      DEFAULT_NOTICE_TITLE_OPTIONS,
    ),
    subTitleOptions: sanitizeOptionList(
      presets.subTitleOptions,
      DEFAULT_NOTICE_SUBTITLE_OPTIONS,
    ),
    richTitleOptions: sanitizeOptionList(presets.richTitleOptions, []),
  };

  await prisma.$executeRaw`DELETE FROM notice_presets`;

  for (let i = 0; i < normalized.titleOptions.length; i++) {
    await prisma.$executeRaw`
      INSERT INTO notice_presets (id, type, value, sortOrder)
      VALUES (${uuidv4()}, ${"title"}, ${normalized.titleOptions[i]}, ${i})
    `;
  }

  for (let i = 0; i < normalized.subTitleOptions.length; i++) {
    await prisma.$executeRaw`
      INSERT INTO notice_presets (id, type, value, sortOrder)
      VALUES (${uuidv4()}, ${"subtitle"}, ${normalized.subTitleOptions[i]}, ${i})
    `;
  }

  for (let i = 0; i < normalized.richTitleOptions.length; i++) {
    await prisma.$executeRaw`
      INSERT INTO notice_presets (id, type, value, sortOrder)
      VALUES (${uuidv4()}, ${"rich_title"}, ${normalized.richTitleOptions[i]}, ${i})
    `;
  }

  await prisma.$executeRaw`
    INSERT INTO notice_presets_meta (id, seeded, seededAt)
    VALUES (1, 1, NOW(3))
    ON DUPLICATE KEY UPDATE seeded = 1
  `;

  return readStoredNoticePresets();
}
