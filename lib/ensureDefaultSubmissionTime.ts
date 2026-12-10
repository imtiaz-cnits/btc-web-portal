import { access, mkdir, writeFile } from "fs/promises";
import path from "path";
import prisma from "@/lib/prisma";
import { getProjectRoot } from "@/lib/upload";
import {
  parseNoticeTableData,
  serializeNoticeTableData,
} from "@/lib/tableEngine/normalizer";

const DEFAULT_TIME = "05:00 PM";
let inFlightPromise: Promise<void> | null = null;
let verifiedDone = false;

function getMarkerPath(): string {
  return path.join(getProjectRoot(), "data", ".last-date-5pm-migrated.json");
}

function toFivePmDhakaDate(dateVal: Date | string | null | undefined): Date | null {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return null;
  const dhakaDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const [year, month, day] = dhakaDateStr.split("-").map(Number);
  // 17:00 Asia/Dhaka (UTC+6) === 11:00 UTC
  return new Date(Date.UTC(year, month - 1, day, 11, 0, 0, 0));
}

function normalizeSellingDateCellToFivePm(raw: string): string {
  const str = String(raw || "").trim();
  if (!str || str.toUpperCase() === "N/A") return str;

  // Match DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY, or YYYY-MM-DD at start
  const dateMatch = str.match(
    /^(\d{1,4}[-\/.]\d{1,2}[-\/.]\d{2,4})(?:\s+.*)?$/,
  );
  if (dateMatch) {
    return `${dateMatch[1]} ${DEFAULT_TIME}`;
  }
  return str;
}

async function runBackfill(): Promise<void> {
  const markerPath = getMarkerPath();
  try {
    await access(markerPath);
    verifiedDone = true;
    return;
  } catch {
    // Marker doesn't exist yet -> run one-time backfill
  }

  try {
    const notices = await prisma.notice.findMany({
      select: {
        id: true,
        lastDate: true,
        tableData: true,
      },
    });

    let updatedCount = 0;

    for (const notice of notices) {
      let nextLastDate: Date | undefined = undefined;
      let nextTableData: string | undefined = undefined;

      if (notice.lastDate) {
        const fivePm = toFivePmDhakaDate(notice.lastDate);
        if (fivePm && fivePm.getTime() !== new Date(notice.lastDate).getTime()) {
          nextLastDate = fivePm;
        }
      }

      if (notice.tableData) {
        try {
          const v3 = parseNoticeTableData(notice.tableData);
          if (v3.tables && v3.tables.length > 0) {
            let tableChanged = false;
            v3.tables.forEach((tbl) => {
              if (tbl.lastDateBlock && tbl.lastDateBlock.trim()) {
                const updatedBlock = normalizeSellingDateCellToFivePm(tbl.lastDateBlock);
                if (updatedBlock !== tbl.lastDateBlock) {
                  tbl.lastDateBlock = updatedBlock;
                  tableChanged = true;
                }
              }

              const sellingColIds = (tbl.headers || [])
                .filter((col) => {
                  if (col.fieldKey === "selling_date") return true;
                  const lower = (col.header || "").toLowerCase();
                  return (
                    lower.includes("selling") ||
                    lower.includes("last date") ||
                    lower.includes("schedule")
                  );
                })
                .map((col) => col.id);

              if (sellingColIds.length > 0 && Array.isArray(tbl.rows)) {
                tbl.rows.forEach((rowObj) => {
                  sellingColIds.forEach((colId) => {
                    const currentVal = rowObj[colId];
                    if (currentVal && String(currentVal).trim()) {
                      const updatedVal = normalizeSellingDateCellToFivePm(currentVal);
                      if (updatedVal !== currentVal) {
                        rowObj[colId] = updatedVal;
                        tableChanged = true;
                      }
                    }
                  });
                });
              }
            });

            if (tableChanged) {
              nextTableData = serializeNoticeTableData(v3);
            }
          }
        } catch {
          // Skip malformed legacy tableData safely
        }
      }

      if (nextLastDate !== undefined || nextTableData !== undefined) {
        await prisma.notice.update({
          where: { id: notice.id },
          data: {
            ...(nextLastDate !== undefined ? { lastDate: nextLastDate } : {}),
            ...(nextTableData !== undefined ? { tableData: nextTableData } : {}),
          },
        });
        updatedCount += 1;
      }
    }

    await mkdir(path.dirname(markerPath), { recursive: true });
    await writeFile(
      markerPath,
      JSON.stringify(
        {
          migratedAt: new Date().toISOString(),
          totalScanned: notices.length,
          updatedCount,
        },
        null,
        2,
      ),
      "utf-8",
    );
    verifiedDone = true;
  } catch (err) {
    console.error("Failed to backfill default 05:00 PM submission time:", err);
  }
}

/**
 * Ensures all previously created notices automatically have 05:00 PM applied once
 * (works automatically on both local and live servers without manual SQL).
 * Future manually edited times are never overwritten.
 */
export async function ensureLegacyNoticesFivePmOnce(): Promise<void> {
  if (verifiedDone) return;
  if (!inFlightPromise) {
    inFlightPromise = runBackfill().finally(() => {
      inFlightPromise = null;
    });
  }
  await inFlightPromise;
}
