import prisma from "@/lib/prisma";
import type { NoaAcceptEditableFields, NoaAcceptSavedEntry } from "@/lib/noaAcceptHelpers";

let noaTableReadyPromise: Promise<void> | null = null;

/**
 * Auto-creates MySQL table `noa_accept_entries` on first use so live deployments
 * persist editable NOA Accept fields without requiring manual Prisma migrations.
 */
async function ensureNoaAcceptTable(): Promise<void> {
  if (!noaTableReadyPromise) {
    noaTableReadyPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS noa_accept_entries (
          rowKey VARCHAR(191) NOT NULL PRIMARY KEY,
          noticeId VARCHAR(64) NOT NULL,
          tenderId VARCHAR(100) NOT NULL DEFAULT '',
          projectName VARCHAR(255) NOT NULL DEFAULT '',
          noaAcceptDate VARCHAR(100) NOT NULL DEFAULT '',
          pgLastDate VARCHAR(100) NOT NULL DEFAULT '',
          pgPaymentDateOk VARCHAR(100) NOT NULL DEFAULT '',
          sale VARCHAR(255) NOT NULL DEFAULT '',
          updatedBy VARCHAR(191) NULL,
          createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          INDEX idx_noa_notice_id (noticeId),
          INDEX idx_noa_tender_id (tenderId)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    })().catch((err) => {
      noaTableReadyPromise = null;
      throw err;
    });
  }

  await noaTableReadyPromise;
}

export async function readAllNoaAcceptEntries(): Promise<Record<string, NoaAcceptSavedEntry>> {
  await ensureNoaAcceptTable();

  const rows = await prisma.$queryRaw<
    Array<{
      rowKey: string;
      noticeId: string;
      tenderId: string;
      projectName: string;
      noaAcceptDate: string;
      pgLastDate: string;
      pgPaymentDateOk: string;
      sale: string;
      updatedAt: Date | string | null;
    }>
  >`
    SELECT rowKey, noticeId, tenderId, projectName, noaAcceptDate, pgLastDate, pgPaymentDateOk, sale, updatedAt
    FROM noa_accept_entries
  `;

  const map: Record<string, NoaAcceptSavedEntry> = {};
  for (const r of rows) {
    map[r.rowKey] = {
      rowKey: String(r.rowKey),
      noticeId: String(r.noticeId || ""),
      tenderId: String(r.tenderId || ""),
      projectName: String(r.projectName || ""),
      noaAcceptDate: String(r.noaAcceptDate || ""),
      pgLastDate: String(r.pgLastDate || ""),
      pgPaymentDateOk: String(r.pgPaymentDateOk || ""),
      sale: String(r.sale || ""),
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : null,
    };
  }

  return map;
}

export async function upsertNoaAcceptEntry(input: {
  rowKey: string;
  noticeId: string;
  tenderId?: string;
  fields: Partial<NoaAcceptEditableFields>;
  updatedBy?: string | null;
}): Promise<NoaAcceptSavedEntry> {
  await ensureNoaAcceptTable();

  const rowKey = String(input.rowKey || "").trim().slice(0, 191);
  const noticeId = String(input.noticeId || "").trim().slice(0, 64);
  const tenderId = String(input.tenderId || "").trim().slice(0, 100);
  const updatedBy = input.updatedBy ? String(input.updatedBy).trim().slice(0, 191) : null;

  const existingRows = await prisma.$queryRaw<
    Array<{
      projectName: string;
      noaAcceptDate: string;
      pgLastDate: string;
      pgPaymentDateOk: string;
      sale: string;
    }>
  >`
    SELECT projectName, noaAcceptDate, pgLastDate, pgPaymentDateOk, sale
    FROM noa_accept_entries
    WHERE rowKey = ${rowKey}
    LIMIT 1
  `;

  const existing = existingRows[0];
  const projectName =
    input.fields.projectName !== undefined
      ? String(input.fields.projectName).slice(0, 255)
      : String(existing?.projectName || "");
  const noaAcceptDate =
    input.fields.noaAcceptDate !== undefined
      ? String(input.fields.noaAcceptDate).slice(0, 100)
      : String(existing?.noaAcceptDate || "");
  const pgLastDate =
    input.fields.pgLastDate !== undefined
      ? String(input.fields.pgLastDate).slice(0, 100)
      : String(existing?.pgLastDate || "");
  const pgPaymentDateOk =
    input.fields.pgPaymentDateOk !== undefined
      ? String(input.fields.pgPaymentDateOk).slice(0, 100)
      : String(existing?.pgPaymentDateOk || "");
  const sale =
    input.fields.sale !== undefined
      ? String(input.fields.sale).slice(0, 255)
      : String(existing?.sale || "");

  await prisma.$executeRaw`
    INSERT INTO noa_accept_entries (
      rowKey, noticeId, tenderId, projectName, noaAcceptDate, pgLastDate, pgPaymentDateOk, sale, updatedBy
    )
    VALUES (
      ${rowKey}, ${noticeId}, ${tenderId}, ${projectName}, ${noaAcceptDate}, ${pgLastDate}, ${pgPaymentDateOk}, ${sale}, ${updatedBy}
    )
    ON DUPLICATE KEY UPDATE
      noticeId = VALUES(noticeId),
      tenderId = VALUES(tenderId),
      projectName = VALUES(projectName),
      noaAcceptDate = VALUES(noaAcceptDate),
      pgLastDate = VALUES(pgLastDate),
      pgPaymentDateOk = VALUES(pgPaymentDateOk),
      sale = VALUES(sale),
      updatedBy = VALUES(updatedBy),
      updatedAt = NOW(3)
  `;

  return {
    rowKey,
    noticeId,
    tenderId,
    projectName,
    noaAcceptDate,
    pgLastDate,
    pgPaymentDateOk,
    sale,
    updatedAt: new Date().toISOString(),
  };
}
