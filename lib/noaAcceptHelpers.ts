import { parseNoticeTableData, tableSpecToRowsArray, detectFieldKey } from "@/lib/tableEngine/normalizer";
import { isSelectedWinnerValue } from "@/lib/tableEngine/sortRows";
import { extractNoticeDepartmentMeta } from "@/lib/noticeDisplay";
import { getDynamicFiscalYear, normalizeFiscalYear, parseDateSafe } from "@/lib/date";

export interface NoaAcceptEditableFields {
  projectName: string;
  noaAcceptDate: string;
  pgLastDate: string;
  pgPaymentDateOk: string;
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
  if (appEstimateCost === null || !Number.isFinite(appEstimateCost)) {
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

export function formatNoaAmount(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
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

/**
 * Extracts all selected winner rows from active Winner (LOTTERY_RESULT) notices
 * and sorts them ascending by Tender ID (smallest ID first).
 */
export function extractNoaAcceptRows(notices: NoaAcceptNoticeSource[]): NoaAcceptRow[] {
  const extracted: Array<NoaAcceptRow & { _order: number }> = [];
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
        (l) => l.includes("selling") || l.includes("last date") || l.includes("schedule"),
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
          _order: seq++,
        });
      });
    });
  }

  // Strictly sort ascending by Tender ID (e.g. 1212, 1213, 1214, 1215 — smallest on top)
  extracted.sort((a, b) => {
    const aInf = !Number.isFinite(a.tenderIdSortNum);
    const bInf = !Number.isFinite(b.tenderIdSortNum);
    if (aInf && bInf) {
      const cmp = a.tenderId.localeCompare(b.tenderId, undefined, { numeric: true, sensitivity: "base" });
      return cmp !== 0 ? cmp : a._order - b._order;
    }
    if (aInf) return 1;
    if (bInf) return -1;
    if (a.tenderIdSortNum !== b.tenderIdSortNum) {
      return a.tenderIdSortNum - b.tenderIdSortNum;
    }
    return a._order - b._order;
  });

  return extracted.map(({ _order: _, ...row }) => row);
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
    row.appEstimateCost !== null ? row.appEstimateCost.toFixed(2) : "",
    formatNoaAmount(row.quotedEstimateCost),
    row.quotedEstimateCost !== null ? row.quotedEstimateCost.toFixed(2) : "",
    formatNoaAmount(row.pgSecurityAmount),
    row.pgSecurityAmount !== null ? row.pgSecurityAmount.toFixed(2) : "",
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
