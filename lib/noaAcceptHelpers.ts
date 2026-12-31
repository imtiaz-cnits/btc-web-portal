import { parseNoticeTableData, tableSpecToRowsArray, detectFieldKey } from "@/lib/tableEngine/normalizer";
import { isSelectedWinnerValue } from "@/lib/tableEngine/sortRows";
import { extractNoticeDepartmentMeta } from "@/lib/noticeDisplay";
import { getDynamicFiscalYear, normalizeFiscalYear, parseDateSafe } from "@/lib/date";

export interface NoaAcceptEditableFields {
  projectName: string;
  noaAcceptDate: string;
  pgLastDate: string;
  pgPaymentDateOk: string; // Stored in DB column pgPaymentDateOk; displayed as "PG BANK NAME"
  sale: string;
}

export interface NoaAcceptSavedEntry extends NoaAcceptEditableFields {
  rowKey: string;
  noticeId: string;
  tenderId: string;
  updatedAt?: string | null;
}

export interface NoaAcceptNoticeSource {
  id: string;
  title: string;
  category: string;
  year?: string | null;
  status: string;
  publishDate?: string | null;
  lastDate?: string | null;
  lotteryDate?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  type: string;
  tableData?: string | null;
}

export interface NoaAcceptRow {
  rowKey: string;
  noticeId: string;
  noticeTitle: string;
  fiscalYear: string;
  tenderId: string;
  tenderIdSortNum: number;
  briefDescription: string;
  departmentName: string;
  location: string;
  openingDate: string;
  appEstimateCost: number | null;
  quotedEstimateCost: number | null;
  pgSecurityAmount: number | null;
  lotteryDate: string;
  awardName: string;
  recencyTimestamp: number;
  sourceOrder: number;
}

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

export function toAsciiDigits(input: string): string {
  return String(input || "").replace(/[০-৯]/g, (d) => {
    const idx = BENGALI_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function roundTo2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

const KNOWN_YELLOW_HEXES = new Set([
  "#fef9c3", // WINNER_ROW_BG_PRESETS Light Yellow
  "#fefce8", // LIGHT_CELL_BG_PRESETS Light Yellow
  "#fef08a",
  "#fde047",
  "#facc15",
  "#fff9c4",
  "#fffde7",
  "#ffffcc",
  "#ffff99",
  "#ffff00",
  "#fdf6b2",
  "#fcf3cf",
  "#fef3c7",
]);

function parseRgbChannels(colorStr: string): { r: number; g: number; b: number } | null {
  const clean = colorStr.trim().toLowerCase();
  if (!clean) return null;

  const hex8 = clean.match(/^#([0-9a-f]{8})$/);
  if (hex8) {
    const h = hex8[1];
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const a = parseInt(h.slice(6, 8), 16) / 255;
    return {
      r: Math.round(r * a + 255 * (1 - a)),
      g: Math.round(g * a + 255 * (1 - a)),
      b: Math.round(b * a + 255 * (1 - a)),
    };
  }

  const hex = clean.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  const rgb = clean.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    return {
      r: parseInt(rgb[1], 10),
      g: parseInt(rgb[2], 10),
      b: parseInt(rgb[3], 10),
    };
  }

  return null;
}

/**
 * Checks whether a Winner List Name cell background color is Yellow (e.g. Light Yellow #fef9c3).
 * Excludes white (#ffffff), orange (#ffedd5, hue ~34°), red, green, blue, and purple presets.
 */
export function isYellowWinnerBgColor(colorStr?: string | null): boolean {
  const clean = String(colorStr || "").trim().toLowerCase();
  if (!clean || clean === "transparent" || clean === "none" || clean === "#ffffff" || clean === "#fff") {
    return false;
  }
  if (clean === "yellow" || clean === "lightyellow" || KNOWN_YELLOW_HEXES.has(clean)) {
    return true;
  }

  const rgb = parseRgbChannels(clean);
  if (!rgb) return false;

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta < 0.06) return false; // neutral gray / white

  let hue = 0;
  if (max === r) {
    hue = (((g - b) / delta) % 6) * 60;
  } else if (max === g) {
    hue = ((b - r) / delta + 2) * 60;
  } else {
    hue = ((r - g) / delta + 4) * 60;
  }
  if (hue < 0) hue += 360;

  const lightness = (max + min) / 2;
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));

  // Pure yellow band: 45°..70° (Light Yellow #fef9c3 is ~55°, Light Orange #ffedd5 is ~34°)
  return hue >= 45 && hue <= 70 && saturation >= 0.35 && lightness >= 0.4;
}

/**
 * Parses APP Estimate Cost strings like "6,67,000", "1556353.00", "15 Lac", "1.5 Cr", or Bengali digits.
 */
export function parseEstimateCostAmount(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }

  const ascii = toAsciiDigits(String(raw)).trim();
  if (!ascii || /^n\/?a$/i.test(ascii) || ascii === "-" || ascii === "—") {
    return null;
  }

  const lower = ascii.toLowerCase();
  const unitMatch = lower.match(/(\d[\d,]*(?:\.\d+)?)\s*(cr|crore|কোটি|lac|lakh|লাখ)/i);
  if (unitMatch) {
    const base = parseFloat(unitMatch[1].replace(/,/g, ""));
    if (!Number.isFinite(base)) return null;
    const unit = unitMatch[2].toLowerCase();
    if (unit === "cr" || unit === "crore" || unit === "কোটি") {
      return base * 10000000;
    }
    return base * 100000;
  }

  const cleaned = ascii.replace(/,/g, "");
  const numMatch = cleaned.match(/\d+(?:\.\d+)?/);
  if (!numMatch) return null;
  const parsed = parseFloat(numMatch[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Computes NOA financial columns:
 * - Quoted Estimate Cost TK. = APP Estimate Cost TK. × 0.95 (5% below APP Estimate)
 * - PG SECURITY AMOUNT = Quoted Estimate Cost TK. × 0.05 (5% of Quoted Estimate)
 */
export function calculateNoaFinancials(appEstimateCost: number | null): {
  appEstimateCost: number | null;
  quotedEstimateCost: number | null;
  pgSecurityAmount: number | null;
} {
  if (appEstimateCost === null || !Number.isFinite(appEstimateCost) || appEstimateCost <= 0) {
    return {
      appEstimateCost: null,
      quotedEstimateCost: null,
      pgSecurityAmount: null,
    };
  }
  const app = roundTo2(appEstimateCost);
  const quoted = roundTo2(app * 0.95);
  const pgSecurity = roundTo2(quoted * 0.05);
  return {
    appEstimateCost: app,
    quotedEstimateCost: quoted,
    pgSecurityAmount: pgSecurity,
  };
}

/**
 * Formats NOA amounts with Bangladesh/Indian comma separation (`en-IN`) as whole Taka only
 * (no decimal point like `.51`, `.23`, `.26`, `.00`, and no `0.00` display).
 */
export function formatNoaAmount(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "";
  const whole = Math.trunc(val + 1e-9);
  if (whole <= 0) return "";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(whole);
}

/**
 * Formats text into a fixed maximum number of words per line
 * while preserving explicit manual newlines.
 */
export function formatWordsPerLine(raw: string, wordsPerLine: number): string {
  const input = String(raw || "");
  if (!input.trim()) return "";
  const limit = Math.max(1, Math.floor(wordsPerLine));

  const segments = input.split(/\r?\n/);
  const outLines: string[] = [];

  for (const seg of segments) {
    const words = seg.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    for (let i = 0; i < words.length; i += limit) {
      outLines.push(words.slice(i, i + limit).join(" "));
    }
  }

  return outLines.join("\n");
}

/**
 * Formats text into max 3 words per line (4th word wraps onto 2nd line, etc.)
 * while preserving explicit manual newlines.
 */
export function formatThreeWordsPerLine(raw: string): string {
  return formatWordsPerLine(raw, 3);
}

/**
 * Formats a date string or Date into DD.MM.YYYY (matching the NOA Accept table convention).
 */
export function formatNoaDateDot(dateInput?: Date | string | null): string {
  if (!dateInput) return "";
  if (typeof dateInput === "string") {
    const trimmed = toAsciiDigits(dateInput).trim();
    if (!trimmed || /^n\/?a$/i.test(trimmed)) return "";

    // Match DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY (with optional trailing time)
    const dmy = trimmed.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (dmy) {
      const dd = dmy[1].padStart(2, "0");
      const mm = dmy[2].padStart(2, "0");
      const yyyy = dmy[3];
      return `${dd}.${mm}.${yyyy}`;
    }

    // Match YYYY-MM-DD (ISO prefix)
    const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (ymd && !trimmed.includes("T")) {
      return `${ymd[3]}.${ymd[2]}.${ymd[1]}`;
    }
  }

  const parsed = parseDateSafe(dateInput);
  if (!parsed || isNaN(parsed.getTime())) return "";

  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
      .format(parsed)
      .replace(/\//g, ".");
  } catch {
    const dd = String(parsed.getDate()).padStart(2, "0");
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const yyyy = parsed.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  }
}

/**
 * Parses a NOA date string (DD.MM.YYYY, DD-MM-YYYY, DD/MM/YYYY, DD.MM.YY, YYYY-MM-DD)
 * into a UTC day timestamp (ms) for accurate chronological sorting (e.g. 11, 12, 13...).
 */
export function parseNoaDateToTimestamp(raw?: string | null): number | null {
  const trimmed = toAsciiDigits(String(raw || "")).trim();
  if (!trimmed) return null;

  // DD.MM.YYYY / DD-MM-YYYY / DD/MM/YYYY (also supports 2-digit year DD.MM.YY)
  const dmy = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const month = parseInt(dmy[2], 10);
    let year = parseInt(dmy[3], 10);
    if (year < 100) year += 2000;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return Date.UTC(year, month - 1, day);
    }
  }

  // YYYY-MM-DD / YYYY.MM.DD
  const ymd = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (ymd) {
    const year = parseInt(ymd[1], 10);
    const month = parseInt(ymd[2], 10);
    const day = parseInt(ymd[3], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return Date.UTC(year, month - 1, day);
    }
  }

  return null;
}

/**
 * Builds the dynamic NOA Accept banner heading from a Bangladesh Fiscal Year ("2026-2027" -> "NOA ACCEPT JULY 2026 TO JUNE 2027").
 */
export function buildNoaAcceptHeading(
  selectedYear?: string | null,
  referenceDate?: Date | string | null,
): string {
  const fy =
    selectedYear && selectedYear !== "all"
      ? normalizeFiscalYear(selectedYear, referenceDate)
      : getDynamicFiscalYear(referenceDate);
  const parts = fy.split("-");
  const startYear = parts[0] || String(new Date().getFullYear());
  const endYear = parts[1] || String((parseInt(startYear, 10) || new Date().getFullYear()) + 1);
  return `NOA ACCEPT JULY ${startYear} TO JUNE ${endYear}`;
}

function normalizeDepartmentLabel(code: string): string {
  const trimmed = (code || "").trim();
  if (!trimmed) return "—";
  const upper = trimmed.toUpperCase();
  if (upper === "ZP") return "Zila Parishad";
  if (upper === "UZP") return "Upazila Parishad";
  if (upper === "POURASHAVA") return "Pourashava";
  return trimmed;
}

function parseTenderIdSortNum(tenderId: string): number {
  const ascii = toAsciiDigits(tenderId).replace(/,/g, "").trim();
  if (!ascii || /^n\/?a$/i.test(ascii)) return Number.POSITIVE_INFINITY;
  if (/^\d+(\.\d+)?$/.test(ascii)) {
    return Number(ascii);
  }
  const firstDigits = ascii.match(/\d+/);
  if (firstDigits) {
    return Number(firstDigits[0]);
  }
  return Number.POSITIVE_INFINITY;
}

function findColumnIndex(headers: string[], fieldKey: string, fallbackMatcher: (lower: string) => boolean): number {
  const byKey = headers.findIndex((h) => detectFieldKey(h || "") === fieldKey);
  if (byKey !== -1) return byKey;
  return headers.findIndex((h) => fallbackMatcher((h || "").toLowerCase()));
}

function resolveNoticeRecencyTimestamp(notice: NoaAcceptNoticeSource, rowLotteryDateDot: string): number {
  const lotteryDateParsed = parseDateSafe(notice.lotteryDate);
  if (lotteryDateParsed && !isNaN(lotteryDateParsed.getTime())) {
    return lotteryDateParsed.getTime();
  }
  const rowLotteryTs = parseNoaDateToTimestamp(rowLotteryDateDot);
  if (rowLotteryTs !== null) {
    return rowLotteryTs;
  }
  const updatedParsed = parseDateSafe(notice.updatedAt);
  if (updatedParsed && !isNaN(updatedParsed.getTime())) {
    return updatedParsed.getTime();
  }
  const pubParsed = parseDateSafe(notice.publishDate || notice.createdAt);
  if (pubParsed && !isNaN(pubParsed.getTime())) {
    return pubParsed.getTime();
  }
  return 0;
}

/**
 * Extracts ONLY yellow-highlighted winner rows (Winner List Name cell with yellow bg)
 * from active Winner (LOTTERY_RESULT) notices.
 */
export function extractNoaAcceptRows(notices: NoaAcceptNoticeSource[]): NoaAcceptRow[] {
  const extracted: NoaAcceptRow[] = [];
  let seq = 0;

  for (const notice of notices) {
    if (!notice || notice.status !== "active" || notice.category !== "LOTTERY_RESULT") {
      continue;
    }
    if (!notice.tableData) continue;

    const fiscalYear = normalizeFiscalYear(notice.year, notice.publishDate || notice.createdAt);
    const deptMeta = extractNoticeDepartmentMeta(notice.title, notice.tableData, false);
    const departmentName = normalizeDepartmentLabel(deptMeta.code);
    const noticeFallbackLocation = deptMeta.place || "";
    const noticeFallbackOpeningDate = formatNoaDateDot(notice.lastDate);
    const noticeFallbackLotteryDate = formatNoaDateDot(notice.lotteryDate);

    let v3Data;
    try {
      v3Data = parseNoticeTableData(notice.tableData);
    } catch {
      continue;
    }

    const tables = v3Data?.tables || [];
    const usedKeyCount = new Map<string, number>();

    tables.forEach((table, tableIdx) => {
      const { headers, rows } = tableSpecToRowsArray(table);
      if (!headers.length || !rows.length) return;

      const winnerColIdx = findColumnIndex(headers, "winner_list_name", (l) => l.includes("winner"));
      if (winnerColIdx === -1) return;

      // Match Quick View / Print / PDF strictly: ONLY per-row winnerRowColors defines a yellow winner cell
      // (never fall back to legacy columnColors which older notices stored before per-row coloring existed)
      const winnerRowColors: string[] = Array.isArray(table.extra?.winnerRowColors)
        ? table.extra.winnerRowColors
        : Array.isArray((table as any).winnerRowColors)
          ? (table as any).winnerRowColors
          : [];

      const tenderIdColIdx = findColumnIndex(
        headers,
        "tender_id",
        (l) => l.replace(/[^a-z0-9]/g, "").includes("tenderid"),
      );
      const descColIdx = findColumnIndex(
        headers,
        "description",
        (l) => l.includes("description") || l.includes("brief") || l.includes("work"),
      );
      const locationColIdx = findColumnIndex(
        headers,
        "location",
        (l) => l.includes("location") || l.includes("স্থান") || l.includes("লোকেশন"),
      );
      const estimateColIdx = findColumnIndex(
        headers,
        "app_estimate_cost",
        (l) => l.includes("estimate") || l.includes("app cost") || l.includes("appcost"),
      );
      const sellingDateColIdx = findColumnIndex(
        headers,
        "selling_date",
        (l) => l.includes("selling") || l.includes("last date") || (l.includes("schedule") && !l.includes("price") && !l.includes("fee")),
      );
      const lotteryDateColIdx = findColumnIndex(
        headers,
        "lottery_date",
        (l) => l.includes("lottery"),
      );

      const tableLocationFallback = (table.workLocation || "").trim() || noticeFallbackLocation;
      const tableLotteryFallback =
        noticeFallbackLotteryDate || formatNoaDateDot(table.lotteryDateBlock);
      const tableOpeningFallback =
        noticeFallbackOpeningDate || formatNoaDateDot(table.lastDateBlock);

      rows.forEach((row, rowIdx) => {
        if (!Array.isArray(row)) return;
        const winnerVal = String(row[winnerColIdx] ?? "").trim();
        if (!isSelectedWinnerValue(winnerVal)) return;

        // ONLY include rows whose Winner List Name cell is explicitly highlighted yellow
        const rowWinnerBg = winnerRowColors[rowIdx] || "";
        if (!isYellowWinnerBgColor(rowWinnerBg)) return;

        const rawTenderId = tenderIdColIdx !== -1 ? String(row[tenderIdColIdx] ?? "").trim() : "";
        const normalizedTid = toAsciiDigits(rawTenderId).replace(/,/g, "").trim();
        const baseKey = normalizedTid
          ? `${notice.id}::tid::${normalizedTid}`
          : `${notice.id}::idx::${tableIdx}_${rowIdx}`;
        const dupCount = usedKeyCount.get(baseKey) || 0;
        usedKeyCount.set(baseKey, dupCount + 1);
        const rowKey = dupCount === 0 ? baseKey : `${baseKey}::${dupCount}`;

        const briefDescription = descColIdx !== -1 ? String(row[descColIdx] ?? "").trim() : "";
        const rowLocation =
          (locationColIdx !== -1 ? String(row[locationColIdx] ?? "").trim() : "") ||
          tableLocationFallback;
        const rowOpeningDate =
          (sellingDateColIdx !== -1 ? formatNoaDateDot(row[sellingDateColIdx]) : "") ||
          tableOpeningFallback;
        const rowLotteryDate =
          (lotteryDateColIdx !== -1 ? formatNoaDateDot(row[lotteryDateColIdx]) : "") ||
          tableLotteryFallback;

        const rawEstimate = estimateColIdx !== -1 ? row[estimateColIdx] : null;
        const parsedEstimate = parseEstimateCostAmount(rawEstimate);
        const financials = calculateNoaFinancials(parsedEstimate);

        extracted.push({
          rowKey,
          noticeId: notice.id,
          noticeTitle: notice.title,
          fiscalYear,
          tenderId: rawTenderId,
          tenderIdSortNum: parseTenderIdSortNum(rawTenderId),
          briefDescription,
          departmentName,
          location: rowLocation || "—",
          openingDate: rowOpeningDate || "—",
          appEstimateCost: financials.appEstimateCost,
          quotedEstimateCost: financials.quotedEstimateCost,
          pgSecurityAmount: financials.pgSecurityAmount,
          lotteryDate: rowLotteryDate || "—",
          awardName: winnerVal,
          recencyTimestamp: resolveNoticeRecencyTimestamp(notice, rowLotteryDate),
          sourceOrder: seq++,
        });
      });
    });
  }

  return extracted;
}

export interface CommittedNoaDates {
  noaAcceptDate?: string;
  pgLastDate?: string;
}

/**
 * Sorts NOA Accept rows:
 * 1. Undated rows (neither NOA ACCEPT DATE nor PG LAST DATE filled) stay at the TOP,
 *    with current/newest rows on top and older rows below.
 * 2. Rows with NOA ACCEPT DATE or PG LAST DATE filled move to the BOTTOM,
 *    ordered chronologically by PG LAST DATE (falling back to NOA ACCEPT DATE).
 */
export function sortNoaAcceptRows(
  rows: NoaAcceptRow[],
  committedDatesMap: Record<string, CommittedNoaDates>,
): NoaAcceptRow[] {
  return [...rows].sort((a, b) => {
    const datesA = committedDatesMap[a.rowKey];
    const datesB = committedDatesMap[b.rowKey];
    const noaRawA = String(datesA?.noaAcceptDate || "").trim();
    const pgRawA = String(datesA?.pgLastDate || "").trim();
    const noaRawB = String(datesB?.noaAcceptDate || "").trim();
    const pgRawB = String(datesB?.pgLastDate || "").trim();

    const hasDateA = noaRawA.length > 0 || pgRawA.length > 0;
    const hasDateB = noaRawB.length > 0 || pgRawB.length > 0;

    // 1. Undated current rows stay at TOP; dated rows (NOA ACCEPT DATE / PG LAST DATE) move to BOTTOM
    if (!hasDateA && hasDateB) return -1;
    if (hasDateA && !hasDateB) return 1;

    // 2. Both have dates (bottom section) -> sort chronologically by PG LAST DATE (or NOA ACCEPT DATE)
    if (hasDateA && hasDateB) {
      const primaryA = pgRawA || noaRawA;
      const primaryB = pgRawB || noaRawB;
      const tsA = parseNoaDateToTimestamp(primaryA);
      const tsB = parseNoaDateToTimestamp(primaryB);
      if (tsA !== null && tsB !== null && tsA !== tsB) {
        return tsA - tsB;
      }
      if (tsA !== null && tsB === null) return -1;
      if (tsA === null && tsB !== null) return 1;
      const cmp = primaryA.localeCompare(primaryB, undefined, { numeric: true, sensitivity: "base" });
      if (cmp !== 0) return cmp;
    }

    // 3. Undated current rows (or tie) -> newest/current on top, older rows below
    if (b.recencyTimestamp !== a.recencyTimestamp) {
      return b.recencyTimestamp - a.recencyTimestamp;
    }

    const aFin = Number.isFinite(a.tenderIdSortNum);
    const bFin = Number.isFinite(b.tenderIdSortNum);
    if (aFin && bFin && a.tenderIdSortNum !== b.tenderIdSortNum) {
      return b.tenderIdSortNum - a.tenderIdSortNum;
    }

    return a.sourceOrder - b.sourceOrder;
  });
}

export function buildNoaRowSearchHaystack(
  row: NoaAcceptRow,
  editable?: Partial<NoaAcceptEditableFields>,
): string {
  return [
    row.tenderId,
    toAsciiDigits(row.tenderId),
    row.briefDescription,
    row.departmentName,
    row.location,
    row.noticeTitle,
    row.fiscalYear,
    editable?.projectName || "",
    row.openingDate,
    formatNoaAmount(row.appEstimateCost),
    row.appEstimateCost !== null ? String(row.appEstimateCost) : "",
    formatNoaAmount(row.quotedEstimateCost),
    row.quotedEstimateCost !== null ? String(row.quotedEstimateCost) : "",
    formatNoaAmount(row.pgSecurityAmount),
    row.pgSecurityAmount !== null ? String(row.pgSecurityAmount) : "",
    row.lotteryDate,
    editable?.noaAcceptDate || "",
    editable?.pgLastDate || "",
    row.awardName,
    editable?.pgPaymentDateOk || "",
    editable?.sale || "",
  ]
    .join(" ")
    .toLowerCase();
}
