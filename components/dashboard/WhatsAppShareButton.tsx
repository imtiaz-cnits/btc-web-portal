"use client";

import React from "react";
import { parseNoticeTableData, tableSpecToRowsArray } from "@/lib/tableEngine/normalizer";
import { stripNoticeDepartmentTag } from "@/lib/noticeDisplay";

interface NoticeItem {
  id: string;
  title: string;
  category: string;
  year?: string | null;
  type: string;
  content?: string | null;
  publishDate?: Date | string | null;
  lastDate?: Date | string | null;
  lotteryDate?: Date | string | null;
  tableData?: string | null;
  filePath?: string | null;
}

const toBengaliDigits = (numStr: string | number) => {
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return numStr.toString().replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)]);
};

const toAsciiDigits = (str: string) =>
  str.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/**
 * Always formats date as dd-mm-yyyy (day-month-year) in Bengali digits
 * using Asia/Dhaka timezone and explicit DD-MM-YYYY / YYYY-MM-DD parsing
 * so day and month NEVER swap (e.g. 08-12-2026 -> ০৮-১২-২০২৬ইং).
 */
const formatBengaliDate = (dateVal: any): string => {
  if (!dateVal) return "";

  if (dateVal instanceof Date) {
    if (isNaN(dateVal.getTime())) return "";
    const formatted = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
      .format(dateVal)
      .replace(/\//g, "-");
    return `${toBengaliDigits(formatted)}ইং`;
  }

  const rawStr = String(dateVal).trim();
  if (!rawStr) return "";

  const asciiStr = toAsciiDigits(rawStr).replace(/ইং$/u, "").trim();

  // 1. ISO date string like 2026-12-08T17:59:59.999Z -> Asia/Dhaka timezone
  if (/^\d{4}-\d{2}-\d{2}T/.test(asciiStr)) {
    const parsedIso = new Date(asciiStr);
    if (!isNaN(parsedIso.getTime())) {
      const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
        .format(parsedIso)
        .replace(/\//g, "-");
      return `${toBengaliDigits(formatted)}ইং`;
    }
  }

  const datePart = asciiStr.split(/\s+/)[0];

  // 2. Explicit DD-MM-YYYY, DD/MM/YYYY, or DD.MM.YYYY — NEVER pass to new Date()!
  const dmyMatch = datePart.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    const year = dmyMatch[3];
    return `${toBengaliDigits(day)}-${toBengaliDigits(month)}-${toBengaliDigits(year)}ইং`;
  }

  // 3. Explicit YYYY-MM-DD, YYYY/MM/DD, or YYYY.MM.DD
  const ymdMatch = datePart.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, "0");
    const day = ymdMatch[3].padStart(2, "0");
    return `${toBengaliDigits(day)}-${toBengaliDigits(month)}-${toBengaliDigits(year)}ইং`;
  }

  // 4. Fallback standard JS Date in Asia/Dhaka timezone
  try {
    const parsed = new Date(asciiStr);
    if (!isNaN(parsed.getTime())) {
      const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
        .format(parsed)
        .replace(/\//g, "-");
      return `${toBengaliDigits(formatted)}ইং`;
    }
  } catch {
    // ignore
  }

  return `${toBengaliDigits(rawStr.replace(/\//g, "-"))}ইং`;
};

const formatBengaliSlashDate = (dateVal: any): string => {
  if (!dateVal) return "";
  const formattedWithDash = formatBengaliDate(dateVal).replace(/ইং$/u, "").trim();
  return formattedWithDash.replace(/-/g, "/");
};

const resolveShareCategoryTag = (
  notice: NoticeItem,
  detectedTableMethod?: string,
): string => {
  if ((notice.type || "").toUpperCase() === "TEXT") {
    return "LTM";
  }

  const rawCat = (notice.category || "").trim().toUpperCase();
  if (rawCat === "OTM" || rawCat === "LTM") {
    return rawCat;
  }

  if (detectedTableMethod === "OTM" || detectedTableMethod === "LTM") {
    return detectedTableMethod;
  }

  const titleUpper = (notice.title || "").toUpperCase();
  if (titleUpper.includes("OTM")) return "OTM";
  if (titleUpper.includes("LTM")) return "LTM";

  if (
    rawCat.includes("LOTTERY") ||
    rawCat.includes("RESULT") ||
    rawCat.includes("PENDING")
  ) {
    return "LTM";
  }

  return rawCat ? rawCat.replace(/_/g, " ") : "";
};

const parseTableMeta = (notice: NoticeItem) => {
  let officeName = "";
  let groupCount = 0;
  let lastDate: any = notice.lastDate;
  let detectedTableMethod = "";
  const isWinnerNotice =
    (notice.category || "").toUpperCase() === "LOTTERY_RESULT" ||
    (notice.category || "").toLowerCase().includes("result");

  if (notice.tableData && (notice.type !== "FILE" || isWinnerNotice)) {
    try {
      const v3Data = parseNoticeTableData(notice.tableData);
      if (v3Data.tables && v3Data.tables.length > 0) {
        const firstTable = v3Data.tables[0] as any;
        officeName = firstTable.title || firstTable.officeName || "";
        groupCount =
          v3Data.tables.reduce((acc: number, t: any) => {
            const { rows } = tableSpecToRowsArray(t);
            return acc + (rows?.length || 0);
          }, 0) || 0;
        if (firstTable.lastDateBlock) lastDate = firstTable.lastDateBlock;

        const { headers, rows } = tableSpecToRowsArray(firstTable);
        const methodIdx = (headers || []).findIndex((h: string) =>
          (h || "").toLowerCase().includes("method"),
        );
        if (methodIdx !== -1 && Array.isArray(rows)) {
          for (const r of rows) {
            const cell = String(r?.[methodIdx] || "").trim().toUpperCase();
            if (cell.includes("OTM")) {
              detectedTableMethod = "OTM";
              break;
            }
            if (cell.includes("LTM")) {
              detectedTableMethod = "LTM";
              break;
            }
          }
        }
        if (!detectedTableMethod) {
          const sub = String(firstTable.subtitle || firstTable.subTitle || "").toUpperCase();
          const tType = String(firstTable.type || "").toUpperCase();
          if (sub.includes("OTM") || tType.includes("OTM")) {
            detectedTableMethod = "OTM";
          } else if (sub.includes("LTM") || tType.includes("LTM")) {
            detectedTableMethod = "LTM";
          }
        }
      }
    } catch (_) {}
  }
  const categoryTag = resolveShareCategoryTag(notice, detectedTableMethod);
  return { officeName, groupCount, lastDate, isWinnerNotice, categoryTag };
};

const formatRichDescriptionText = (raw?: string | null): string => {
  if (!raw) return "";
  return String(raw)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const buildWhatsAppMessage = (notice: NoticeItem) => {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { officeName, groupCount, lastDate, isWinnerNotice, categoryTag } = parseTableMeta(notice);
  const categorySuffix = categoryTag ? ` (${categoryTag})` : "";
  const normalizeStr = (s: string) =>
    s ? s.replace(/\s+/g, "").trim().toLowerCase() : "";
  const richDescription = formatRichDescriptionText(notice.content);

  // Winner / Lottery Result dynamic message format:
  // লটারী নোটিশ (LTM) । ১০ গ্রুপ
  // বাংলাদেশ পানি উন্নয়ন বোর্ড সিভিল পাবনা
  // তারিখ : ০৩/১২/২০২৬, নোটিশের লটারী ফলাফল।
  // {origin}/egp-notice/{id}
  if (isWinnerNotice) {
    const rawDisplayTitle = stripNoticeDepartmentTag(notice.title || officeName || "");
    const displayTitle =
      rawDisplayTitle.replace(/^(লটার[ীি]\s*ফলাফল\s*[-:।|]*\s*)/u, "").trim() ||
      rawDisplayTitle;
    const line1 =
      groupCount > 0
        ? `লটারী নোটিশ${categorySuffix} । ${toBengaliDigits(groupCount)} গ্রুপ`
        : `লটারী নোটিশ${categorySuffix}`;
    const dateRef = lastDate || notice.lotteryDate || notice.publishDate;
    const dateSlash = dateRef ? formatBengaliSlashDate(dateRef) : "";
    const line3 = dateSlash
      ? `তারিখ : ${dateSlash}, নোটিশের লটারী ফলাফল।`
      : "নোটিশের লটারী ফলাফল।";

    const winnerLines = [line1];
    if (displayTitle) {
      winnerLines.push(displayTitle);
    }
    winnerLines.push(line3);
    winnerLines.push(`${origin}/egp-notice/${notice.id}`);

    return winnerLines.join("\n");
  }

  const cleanOfficeName = stripNoticeDepartmentTag(officeName);
  const cleanNoticeTitle = stripNoticeDepartmentTag(notice.title);

  const lines: string[] = [];

  // Line 1: টেন্ডার নোটিশ (LTM/OTM) । ৪ গ্রুপ
  if (groupCount > 0) {
    lines.push(`টেন্ডার নোটিশ${categorySuffix} । ${toBengaliDigits(groupCount)} গ্রুপ`);
  } else {
    lines.push(`টেন্ডার নোটিশ${categorySuffix}`);
  }

  // Line 2: অফিস নাম / শিরোনাম
  if (cleanOfficeName) {
    lines.push(cleanOfficeName);
  }
  if (cleanNoticeTitle && normalizeStr(cleanNoticeTitle) !== normalizeStr(cleanOfficeName)) {
    lines.push(cleanNoticeTitle);
  }

  // Rich Description content (if available)
  if (richDescription) {
    lines.push("");
    lines.push(richDescription);
  }

  // শেষ তারিখ (dd-mm-yyyy)
  if (lastDate) {
    if (richDescription) lines.push("");
    lines.push(`শেষ তারিখ: ${formatBengaliDate(lastDate)}`);
  }

  // লিঙ্ক
  lines.push(`${origin}/egp-notice/${notice.id}`);

  return lines.join("\n");
};

export default function WhatsAppShareButton({ notice }: { notice: NoticeItem }) {
  const handleShareClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const finalMessage = buildWhatsAppMessage(notice);
    const encodedMsg = encodeURIComponent(finalMessage);
    const waUrl = `https://wa.me/?text=${encodedMsg}`;
    window.open(waUrl, "_blank");
  };

  return (
    <button
      type="button"
      onClick={handleShareClick}
      className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg transition inline-flex items-center justify-center border-0 active:scale-95 shadow-sm cursor-pointer"
      title="Share to WhatsApp"
    >
      <svg
        className="w-4 h-4 fill-current text-white"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.713-1.455L0 24zm6.59-4.846c1.66.986 3.284 1.447 4.908 1.448 5.41-.001 9.812-4.417 9.815-9.83.002-2.623-1.01-5.086-2.854-6.93C16.671 1.997 14.213 1.002 11.6 1.002c-5.418 0-9.825 4.414-9.828 9.828-.001 1.706.46 3.376 1.34 4.872l-.99 3.619 3.716-.975c1.472.805 2.923 1.157 4.219 1.157zm11.233-6.993c-.3-.15-1.776-.876-2.05-.976-.275-.1-.475-.15-.675.15-.2.3-.775.976-.95 1.176-.175.2-.35.225-.65.075-.3-.15-1.267-.467-2.414-1.492-.892-.796-1.494-1.78-1.669-2.08-.175-.3-.018-.462.13-.61.135-.133.3-.35.45-.525.15-.175.2-.3.3-.5.1-.2.05-.375-.025-.525-.075-.15-.675-1.625-.925-2.225-.244-.589-.493-.51-.675-.52-.172-.007-.368-.007-.565-.007-.196 0-.518.074-.789.37-.272.295-1.037 1.012-1.037 2.47 0 1.456 1.06 2.868 1.208 3.067.147.2 2.087 3.186 5.055 4.47.705.305 1.256.488 1.685.625.708.226 1.35.194 1.858.118.567-.085 1.776-.726 2.025-1.428.25-.701.25-1.302.175-1.428-.075-.125-.275-.2-.575-.35z" />
      </svg>
    </button>
  );
}
