import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";
import prisma from "@/lib/prisma";
import { getProjectRoot } from "@/lib/upload";

export interface GallerySettings {
  tagBn: string;
  tagEn: string;
  titleBn: string;
  titleEn: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  titleBn: string;
  tag: string;
  tagBn: string;
  galleryDate: string;
  image: string;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryData {
  settings: GallerySettings;
  items: GalleryItem[];
}

export const GALLERY_TAG_BN_MAP: Record<string, string> = {
  ARCHITECTURE: "স্থাপত্য",
  CRAFTSMANSHIP: "শিল্পকর্ম",
  CONSTRUCTION: "নির্মাণ",
  ENGINEERING: "প্রকৌশল",
  INTERIOR: "ইন্টেরিয়র",
  EXTERIOR: "এক্সটেরিয়র",
  "SITE WORK": "সাইট ওয়ার্ক",
  COMPLETED: "সম্পন্ন",
};

export const DEFAULT_GALLERY_SETTINGS: GallerySettings = {
  tagBn: "আমাদের গ্যালারি",
  tagEn: "OUR GALLERY",
  titleBn: "ছবিতে আমাদের পথচলা ও কাজের নিখুঁত শিল্পকর্ম",
  titleEn: "Our Journey in Pictures, Showcasing Our Craftsmanship",
};

export const DEFAULT_GALLERY_ITEMS: Array<{
  id: string;
  slotOrder: number;
  title: string;
  titleBn: string;
  tag: string;
  tagBn: string;
  galleryDate: string;
  image: string;
}> = [
  {
    id: "default-gallery-1",
    slotOrder: 1,
    title: "Modern Building Architecture",
    titleBn: "আধুনিক ভবনের স্থাপত্যশৈলী",
    tag: "ARCHITECTURE",
    tagBn: "স্থাপত্য",
    galleryDate: "20-12-2026",
    image: "default:gallery1",
  },
  {
    id: "default-gallery-2",
    slotOrder: 2,
    title: "Precision Engineering & Steelwork",
    titleBn: "নিখুঁত প্রকৌশল ও স্টিলওয়ার্ক",
    tag: "CRAFTSMANSHIP",
    tagBn: "শিল্পকর্ম",
    galleryDate: "18-12-2026",
    image: "default:gallery2",
  },
  {
    id: "default-gallery-3",
    slotOrder: 3,
    title: "Active Construction Team",
    titleBn: "সক্রিয় নির্মাণ টিম",
    tag: "CONSTRUCTION",
    tagBn: "নির্মাণ",
    galleryDate: "15-12-2026",
    image: "default:gallery3",
  },
  {
    id: "default-gallery-4",
    slotOrder: 4,
    title: "Structural Reinforcement Work",
    titleBn: "কাঠামোগত রড বাইন্ডিং কাজ",
    tag: "ENGINEERING",
    tagBn: "প্রকৌশল",
    galleryDate: "10-12-2026",
    image: "default:gallery4",
  },
];

function formatDhakaDmy(dateVal: Date | string): string {
  try {
    const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
    if (isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
      .format(d)
      .replace(/\//g, "-");
  } catch {
    return "";
  }
}

async function ensureColumnExists(
  tableName: string,
  columnName: string,
  alterSql: string,
): Promise<void> {
  const colRows = await prisma.$queryRaw<Array<{ cnt: bigint | number }>>`
    SELECT COUNT(*) AS cnt
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = ${tableName}
      AND COLUMN_NAME = ${columnName}
  `;
  if (Number(colRows[0]?.cnt || 0) === 0) {
    await prisma.$executeRawUnsafe(alterSql);
  }
}

let galleryTablesReadyPromise: Promise<void> | null = null;

/**
 * Auto-creates MySQL tables `about_gallery_settings`, `about_gallery_items`, and
 * `about_gallery_meta` on first use (no manual Prisma schema migration needed).
 * Safely adds `galleryDate`, `titleBn`, and `tagBn` columns when upgrading existing DBs.
 * Marks `seeded = 1` once so deleted default images NEVER re-appear on reload or redeploy.
 */
async function ensureGalleryTables(): Promise<void> {
  if (!galleryTablesReadyPromise) {
    galleryTablesReadyPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS about_gallery_settings (
          id INT NOT NULL PRIMARY KEY,
          tagBn VARCHAR(255) NOT NULL,
          tagEn VARCHAR(255) NOT NULL,
          titleBn VARCHAR(500) NOT NULL,
          titleEn VARCHAR(500) NOT NULL,
          updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS about_gallery_items (
          id VARCHAR(64) NOT NULL PRIMARY KEY,
          slotOrder INT NOT NULL DEFAULT 0,
          title VARCHAR(255) NOT NULL DEFAULT '',
          titleBn VARCHAR(255) NOT NULL DEFAULT '',
          tag VARCHAR(120) NOT NULL DEFAULT '',
          tagBn VARCHAR(120) NOT NULL DEFAULT '',
          galleryDate VARCHAR(64) NOT NULL DEFAULT '',
          image VARCHAR(500) NOT NULL,
          createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          INDEX idx_gallery_created (createdAt)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await ensureColumnExists(
        "about_gallery_items",
        "galleryDate",
        "ALTER TABLE about_gallery_items ADD COLUMN galleryDate VARCHAR(64) NOT NULL DEFAULT '' AFTER tag",
      );
      await ensureColumnExists(
        "about_gallery_items",
        "titleBn",
        "ALTER TABLE about_gallery_items ADD COLUMN titleBn VARCHAR(255) NOT NULL DEFAULT '' AFTER title",
      );
      await ensureColumnExists(
        "about_gallery_items",
        "tagBn",
        "ALTER TABLE about_gallery_items ADD COLUMN tagBn VARCHAR(120) NOT NULL DEFAULT '' AFTER tag",
      );

      // Backfill Bengali labels on default seeded items if blank (never recreates deleted rows)
      for (const def of DEFAULT_GALLERY_ITEMS) {
        await prisma.$executeRaw`
          UPDATE about_gallery_items
          SET titleBn = CASE WHEN titleBn = '' THEN ${def.titleBn} ELSE titleBn END,
              tagBn = CASE WHEN tagBn = '' THEN ${def.tagBn} ELSE tagBn END
          WHERE id = ${def.id}
        `;
      }

      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS about_gallery_meta (
          id INT NOT NULL PRIMARY KEY,
          seeded TINYINT(1) NOT NULL DEFAULT 0,
          seededAt DATETIME(3) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Seed default settings row if missing
      const existingSettings = await prisma.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM about_gallery_settings WHERE id = 1 LIMIT 1
      `;
      if (existingSettings.length === 0) {
        await prisma.$executeRaw`
          INSERT INTO about_gallery_settings (id, tagBn, tagEn, titleBn, titleEn)
          VALUES (
            1,
            ${DEFAULT_GALLERY_SETTINGS.tagBn},
            ${DEFAULT_GALLERY_SETTINGS.tagEn},
            ${DEFAULT_GALLERY_SETTINGS.titleBn},
            ${DEFAULT_GALLERY_SETTINGS.titleEn}
          )
        `;
      }

      // Seed default 4 gallery items strictly once so deletes are permanent
      const metaRows = await prisma.$queryRaw<
        Array<{ id: number; seeded: number | boolean }>
      >`SELECT id, seeded FROM about_gallery_meta WHERE id = 1 LIMIT 1`;

      const alreadySeeded = metaRows.length > 0 && Boolean(metaRows[0].seeded);
      if (!alreadySeeded) {
        const countRows = await prisma.$queryRaw<Array<{ cnt: bigint | number }>>`
          SELECT COUNT(*) AS cnt FROM about_gallery_items
        `;
        if (Number(countRows[0]?.cnt || 0) === 0) {
          for (const item of DEFAULT_GALLERY_ITEMS) {
            await prisma.$executeRaw`
              INSERT INTO about_gallery_items (id, slotOrder, title, titleBn, tag, tagBn, galleryDate, image)
              VALUES (${item.id}, ${item.slotOrder}, ${item.title}, ${item.titleBn}, ${item.tag}, ${item.tagBn}, ${item.galleryDate}, ${item.image})
            `;
          }
        }
        await prisma.$executeRaw`
          INSERT INTO about_gallery_meta (id, seeded, seededAt)
          VALUES (1, 1, NOW(3))
          ON DUPLICATE KEY UPDATE seeded = 1, seededAt = COALESCE(seededAt, NOW(3))
        `;
      }
    })().catch((err) => {
      galleryTablesReadyPromise = null;
      throw err;
    });
  }
  await galleryTablesReadyPromise;
}

function getGalleryUploadDir(): string {
  return path.join(getProjectRoot(), "public", "assets", "img", "gallery");
}

/**
 * Optimizes an uploaded image using `sharp` into a lightweight WebP file
 * (max 1400x1400 inside, EXIF auto-rotate, quality 80) for super-fast loading.
 */
export async function optimizeAndSaveGalleryImage(file: File): Promise<{
  imageUrl: string;
  originalBytes: number;
  optimizedBytes: number;
}> {
  const bytes = await file.arrayBuffer();
  const inputBuffer = Buffer.from(bytes);
  const originalBytes = inputBuffer.length;

  const uploadDir = getGalleryUploadDir();
  await mkdir(uploadDir, { recursive: true });

  const fileName = `${uuidv4()}.webp`;
  const targetPath = path.join(uploadDir, fileName);

  const optimizedBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: 1400,
      height: 1400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();

  await writeFile(targetPath, optimizedBuffer);

  return {
    imageUrl: `/api/files/assets/img/gallery/${fileName}`,
    originalBytes,
    optimizedBytes: optimizedBuffer.length,
  };
}

/**
 * Safely deletes a runtime-uploaded gallery image file from disk.
 * Static default images ("default:gallery*") are never touched.
 */
export async function removeGalleryUploadedFile(
  imageUrl: string | null | undefined,
): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith("/api/files/assets/img/gallery/")) {
    return;
  }
  const cleanName = path.basename(imageUrl.split("?")[0]);
  if (!cleanName || cleanName === "." || cleanName === "..") {
    return;
  }
  const filePath = path.join(getGalleryUploadDir(), cleanName);
  try {
    await unlink(filePath);
  } catch {
    // Ignore if already removed or missing
  }
}

export async function readStoredGallery(): Promise<GalleryData> {
  await ensureGalleryTables();

  const [settingsRows, itemRows] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        tagBn: string;
        tagEn: string;
        titleBn: string;
        titleEn: string;
      }>
    >`SELECT tagBn, tagEn, titleBn, titleEn FROM about_gallery_settings WHERE id = 1 LIMIT 1`,
    prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        titleBn: string | null;
        tag: string;
        tagBn: string | null;
        galleryDate: string | null;
        image: string;
        createdAt: Date | string;
        updatedAt: Date | string;
      }>
    >`SELECT id, title, titleBn, tag, tagBn, galleryDate, image, createdAt, updatedAt FROM about_gallery_items ORDER BY createdAt DESC, id DESC`,
  ]);

  const s = settingsRows[0];
  const settings: GallerySettings = {
    tagBn: s?.tagBn?.trim() || DEFAULT_GALLERY_SETTINGS.tagBn,
    tagEn: s?.tagEn?.trim() || DEFAULT_GALLERY_SETTINGS.tagEn,
    titleBn: s?.titleBn?.trim() || DEFAULT_GALLERY_SETTINGS.titleBn,
    titleEn: s?.titleEn?.trim() || DEFAULT_GALLERY_SETTINGS.titleEn,
  };

  const items: GalleryItem[] = itemRows.map((r) => {
    const createdIso =
      r.createdAt instanceof Date
        ? r.createdAt.toISOString()
        : new Date(r.createdAt).toISOString();
    const updatedIso =
      r.updatedAt instanceof Date
        ? r.updatedAt.toISOString()
        : new Date(r.updatedAt).toISOString();
    const savedDate = String(r.galleryDate || "").trim();
    const tagEn = String(r.tag || "").trim();
    const tagBnRaw = String(r.tagBn || "").trim();

    return {
      id: r.id,
      title: String(r.title || "").trim(),
      titleBn: String(r.titleBn || "").trim(),
      tag: tagEn,
      tagBn: tagBnRaw || GALLERY_TAG_BN_MAP[tagEn.toUpperCase()] || "",
      galleryDate: savedDate || formatDhakaDmy(createdIso),
      image: String(r.image || "").trim(),
      createdAt: createdIso,
      updatedAt: updatedIso,
    };
  });

  return { settings, items };
}

export async function updateGallerySettings(
  next: Partial<GallerySettings>,
): Promise<GallerySettings> {
  await ensureGalleryTables();

  const current = (await readStoredGallery()).settings;
  const tagBn =
    (next.tagBn ?? current.tagBn).trim() || DEFAULT_GALLERY_SETTINGS.tagBn;
  const tagEn = (next.tagEn ?? current.tagEn).trim() || tagBn;
  const titleBn =
    (next.titleBn ?? current.titleBn).trim() || DEFAULT_GALLERY_SETTINGS.titleBn;
  const titleEn = (next.titleEn ?? current.titleEn).trim() || titleBn;

  await prisma.$executeRaw`
    INSERT INTO about_gallery_settings (id, tagBn, tagEn, titleBn, titleEn)
    VALUES (1, ${tagBn}, ${tagEn}, ${titleBn}, ${titleEn})
    ON DUPLICATE KEY UPDATE
      tagBn = VALUES(tagBn),
      tagEn = VALUES(tagEn),
      titleBn = VALUES(titleBn),
      titleEn = VALUES(titleEn)
  `;

  return { tagBn, tagEn, titleBn, titleEn };
}

export async function createGalleryItem(input: {
  title: string;
  titleBn: string;
  tag: string;
  tagBn: string;
  galleryDate: string;
  image: string;
}): Promise<GalleryData> {
  await ensureGalleryTables();

  const id = `gal-${uuidv4()}`;
  const finalDate = input.galleryDate.trim() || formatDhakaDmy(new Date());
  const cleanTitleEn = input.title.trim();
  const cleanTitleBn = input.titleBn.trim();
  const cleanTagEn = input.tag.trim();
  const cleanTagBn =
    input.tagBn.trim() || GALLERY_TAG_BN_MAP[cleanTagEn.toUpperCase()] || "";

  await prisma.$executeRaw`
    INSERT INTO about_gallery_items (id, slotOrder, title, titleBn, tag, tagBn, galleryDate, image)
    VALUES (${id}, 0, ${cleanTitleEn}, ${cleanTitleBn}, ${cleanTagEn}, ${cleanTagBn}, ${finalDate}, ${input.image})
  `;

  return readStoredGallery();
}

export async function updateGalleryItem(
  id: string,
  input: {
    title: string;
    titleBn: string;
    tag: string;
    tagBn: string;
    galleryDate: string;
    image?: string;
  },
): Promise<{
  found: boolean;
  oldImageToRemove?: string;
  data?: GalleryData;
}> {
  await ensureGalleryTables();

  const existing = (await readStoredGallery()).items;
  const target = existing.find((i) => i.id === id);
  if (!target) {
    return { found: false };
  }

  const nextImage = input.image ? input.image : target.image;
  const oldImageToRemove =
    input.image && input.image !== target.image ? target.image : undefined;
  const finalDate =
    input.galleryDate.trim() || target.galleryDate || formatDhakaDmy(new Date());
  const cleanTagEn = input.tag.trim();
  const cleanTagBn =
    input.tagBn.trim() || GALLERY_TAG_BN_MAP[cleanTagEn.toUpperCase()] || "";

  await prisma.$executeRaw`
    UPDATE about_gallery_items
    SET title = ${input.title.trim()},
        titleBn = ${input.titleBn.trim()},
        tag = ${cleanTagEn},
        tagBn = ${cleanTagBn},
        galleryDate = ${finalDate},
        image = ${nextImage}
    WHERE id = ${id}
  `;

  return {
    found: true,
    oldImageToRemove,
    data: await readStoredGallery(),
  };
}

export async function deleteGalleryItem(id: string): Promise<{
  deleted: boolean;
  deletedItem?: GalleryItem;
  data?: GalleryData;
}> {
  await ensureGalleryTables();

  const existing = (await readStoredGallery()).items;
  const target = existing.find((i) => i.id === id);
  if (!target) {
    return { deleted: false };
  }

  await prisma.$executeRaw`
    DELETE FROM about_gallery_items WHERE id = ${id}
  `;

  await removeGalleryUploadedFile(target.image);

  return {
    deleted: true,
    deletedItem: target,
    data: await readStoredGallery(),
  };
}
