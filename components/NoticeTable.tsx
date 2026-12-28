"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Landmark, Info, AlertCircle, Loader2, Phone, MapPin, Globe, Mail } from "lucide-react";
import { sanitizeBijoyDeep, autoConvertBijoy } from "@/lib/bijoyToUnicode";
import { parseNoticeTableData, tableSpecToRowsArray } from "@/lib/tableEngine/normalizer";
import {
  sortRowsByTenderIdAsc,
  sortPairedRowsByTenderIdAsc,
  sortWinnerPairedRowsFirst,
  isSelectedWinnerValue,
  PENDING_WINNER_LABEL,
} from "@/lib/tableEngine/sortRows";
import { resolveNoticeFileUrl, buildNoticeDownloadFilename, resolveNoticeMethodTag } from "@/lib/fileUrl";
import { getDynamicFiscalYear } from "@/lib/date";
import { resolveDynamicPayOrderTo } from "@/lib/payOrder";
import {
  stripNoticeDepartmentTag,
  extractNoticeDepartmentWithPlace,
  getNoticeLotteryPendingCount,
} from "@/lib/noticeDisplay";
import {
  DEFAULT_LIGHT_LTM_HEADER_BG,
  DEFAULT_LIGHT_OTM_HEADER_BG,
  LIGHT_TOTAL_ROW_BG,
  LIGHT_INFO_LABEL_BG,
  DATE_BADGE_MAROON_BG,
  DATE_BADGE_GREEN_BG,
  formatWinnerNameTwoWordsPerLine,
  softenTableColor,
  stripPointZeroZero,
  stripAmountDecimals,
} from "@/lib/tableColors";
import { useLanguage } from "@/lib/LanguageContext";

interface Notice {
  id: string;
  no?: string;
  title: string;
  publishDate?: string;
  date: string;
  lotteryDate?: string;
  year?: string;
  fileUrl: string;
  category: string;
  tableData?: string | null;
}

interface NoticeTableProps {
  notices: Notice[];
  category?: string;
}

// -----------------------------------------------
// Helpers for table preview used in PDF capture
// -----------------------------------------------
const formatDisplayDate = (dateStr: any) => {
  if (dateStr === null || dateStr === undefined) return "";
  const str = String(dateStr).trim();
  if (!str) return "";

  if (str.includes("T")) {
    const datePart = str.split("T")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      const [y, m, d] = datePart.split("-");
      return `${d}-${m}-${y}`;
    }
  }

  const parts = str.split(/\s+/);
  const datePart = parts[0];
  const timePart = parts.slice(1).join(" ");

  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [y, m, d] = datePart.split("-");
    return timePart ? `${d}-${m}-${y} ${timePart}` : `${d}-${m}-${y}`;
  }

  if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/.test(datePart)) {
    return str.replace(/\//g, "-");
  }

  const strictDatePattern =
    /^(?:\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,.-]+\d{1,2}[\s,.-]+\d{2,4}|\d{1,2}[\s,.-]+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,.-]+\d{2,4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?)?$/i;
  if (str.length > 40 || !strictDatePattern.test(str)) {
    return str;
  }

  const parsed = Date.parse(str);
  if (!isNaN(parsed)) {
    const dateObj = new Date(parsed);
    const d = String(dateObj.getDate()).padStart(2, "0");
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const y = dateObj.getFullYear();
    return `${d}-${m}-${y}`;
  }

  return str;
};

const formatDateOnlyDisplay = (dateStr: any) => {
  const formatted = formatDisplayDate(dateStr);
  if (!formatted) return "";
  return formatted.split(/\s+/)[0] || formatted;
};

const isCurrencyColumn = (hdr: string) => {
  if (!hdr) return false;
  const lower = hdr.toLowerCase();
  return (
    lower.includes("cost") ||
    lower.includes("tk") ||
    lower.includes("taka") ||
    lower.includes("security") ||
    lower.includes("fees") ||
    lower.includes("fee") ||
    lower.includes("price") ||
    lower.includes("amount") ||
    lower.includes("turn over") ||
    lower.includes("turnover") ||
    lower.includes("similar work") ||
    lower.includes("similar") ||
    lower.includes("credit") ||
    lower.includes("টাকা")
  );
};

const parseFullNumericAmount = (val: string): number | null => {
  if (!val) return null;
  const str = String(val).trim();
  const lower = str.toLowerCase();

  if (lower.includes("cr")) {
    const numPart = parseFloat(lower.replace(/[^0-9.]/g, ""));
    if (!isNaN(numPart)) return numPart * 10000000;
  }
  if (lower.includes("lac") || lower.includes("lakh")) {
    const numPart = parseFloat(lower.replace(/[^0-9.]/g, ""));
    if (!isNaN(numPart)) return numPart * 100000;
  }

  const cleanVal = str.replace(/,/g, "").trim();
  const num = parseFloat(cleanVal);
  if (!isNaN(num) && /^\d+(\.\d+)?$/.test(cleanVal)) {
    return num;
  }

  return null;
};

const formatCellValue = (val: string, hdr: string) => {
  if (!val) return "";
  const str = String(val).trim();
  const lowerHdr = (hdr || "").toLowerCase();
  const compactHdr = lowerHdr.replace(/[^a-z0-9]/g, "");

  if (compactHdr === "tenderid" || compactHdr.includes("tenderid") || compactHdr === "slno" || compactHdr === "sl") {
    return str;
  }

  const isFullNumberAmountCol =
    lowerHdr.includes("estimate") ||
    lowerHdr.includes("app cost") ||
    lowerHdr.includes("appcost") ||
    lowerHdr.includes("app estimate") ||
    lowerHdr.includes("tender security") ||
    lowerHdr.includes("security");

  if (isFullNumberAmountCol) {
    const fullNum = parseFullNumericAmount(str);
    if (fullNum !== null) {
      return Math.trunc(fullNum).toLocaleString("en-IN");
    }
    return stripAmountDecimals(str);
  }

  if (isCurrencyColumn(hdr)) {
    const fullNum = parseFullNumericAmount(str);
    if (fullNum !== null) {
      if (fullNum >= 10000000) {
        const crVal = fullNum / 10000000;
        return `${parseFloat(crVal.toFixed(2))} Cr`;
      } else if (fullNum >= 100000) {
        const lacVal = fullNum / 100000;
        return `${parseFloat(lacVal.toFixed(2))} Lac`;
      }

      return Math.trunc(fullNum).toLocaleString("en-IN");
    }
    return stripAmountDecimals(str);
  }
  const isDateColumn =
    lowerHdr.includes("date") ||
    lowerHdr.includes("selling") ||
    lowerHdr.includes("schedule") ||
    lowerHdr.includes("deadline") ||
    lowerHdr.includes("time") ||
    lowerHdr.includes("তারিখ");

  if (isDateColumn) {
    return formatDisplayDate(str);
  }
  return stripPointZeroZero(str);
};

const getSellingDateDisplay = (formattedVal: string) => {
  if (!formattedVal || formattedVal === "N/A") return { datePart: formattedVal, timePart: "" };
  const str = String(formattedVal).trim();

  const timeMatches = str.match(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?\b/gi);
  const parts = str.split(/\s+/);
  const datePart = parts[0];

  if (timeMatches && timeMatches.length > 0) {
    const lastTime = timeMatches[timeMatches.length - 1];
    return { datePart, timePart: lastTime };
  }

  const timePart = parts.slice(1).join(" ").trim();
  const isPureDate = /^\d{1,4}[-\/.]\d{1,2}[-\/.]\d{2,4}$/.test(datePart);
  return { datePart, timePart: timePart || (isPureDate ? "05:00 PM" : "") };
};

const getLocationWords = (val: string): string[] => {
  if (!val || val === "N/A") return val ? [val] : [];
  return String(val)
    .replace(/,\s*/g, ", ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
};

const getFormattedPrintDateTime = () => {
  const now = new Date();
  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };
  const formatter = new Intl.DateTimeFormat("en-GB", formatOptions);
  const parts = formatter.formatToParts(now);
  const day = parts.find((p) => p.type === "day")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const year = parts.find((p) => p.type === "year")?.value;
  const hour = parts.find((p) => p.type === "hour")?.value || "";
  const minute = parts.find((p) => p.type === "minute")?.value;
  let dayPeriod = parts.find((p) => p.type === "dayPeriod")?.value || "";
  dayPeriod = dayPeriod.toUpperCase();

  return `${day}/${month}/${year}, ${hour}:${minute} ${dayPeriod}`;
};

const isBankCreditColumn = (hdr: string) => {
  const lower = (hdr || "").toLowerCase();
  return lower.includes("bank credit") || lower.includes("credit line");
};

const formatHeaderTitle = (hdr: string, noticeCategory?: string, tableType?: string) => {
  if (!hdr) return "";
  const str = String(hdr).trim();
  const lower = str.toLowerCase();

  if (lower.replace(/\s+/g, "") === "tenderid" || lower === "tender id") return "Tender ID";
  if (lower.includes("work location") || lower.includes("worklocation")) return "Location";
  if (lower === "method" || lower.includes("type of method") || lower.includes("type of mathod") || lower.includes("typeofmethod")) {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Met-</span>
        <span>hod</span>
      </div>
    );
  }

  if (lower.includes("selling") || lower.includes("last date")) {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Schedule &</span>
        <span>Selling Date</span>
      </div>
    );
  }

  if (lower.includes("app estimate") || lower.includes("estimate cost")) {
    const isOtm =
      (noticeCategory || "").toUpperCase().includes("OTM") ||
      (tableType || "").toUpperCase().includes("OTM");
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>{isOtm ? "APP Estimate" : "Estimate"}</span>
        <span>Cost Tk.</span>
      </div>
    );
  }

  if (lower.includes("bank credit") || lower.includes("credit line")) {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Bank</span>
        <span>Credit</span>
      </div>
    );
  }

  if (lower.includes("turn over") || lower.includes("turnover")) {
    const yearMatch = str.match(/\b\d+\s*(?:Years?|year|yrs?)\b/i);
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Turn Over</span>
        <span>{yearMatch ? yearMatch[0] : "05 Years"}</span>
      </div>
    );
  }

  if (lower.includes("similar work") || lower.includes("similar")) {
    const yearMatch = str.match(/\b\d+\s*(?:Years?|year|yrs?)\b/i);
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Similar Work</span>
        <span>{yearMatch ? yearMatch[0] : "05 Years"}</span>
      </div>
    );
  }

  if (
    lower.includes("document price") ||
    (lower.includes("document") && lower.includes("price")) ||
    lower.includes("schedule price") ||
    lower.includes("doc fees") ||
    lower.includes("doc price")
  ) {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Schedule</span>
        <span>Price. Tk</span>
      </div>
    );
  }

  if (lower.includes("tender security") || lower.includes("security")) {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>(BD) Tender</span>
        <span>Security</span>
      </div>
    );
  }

  if (lower.includes("winner")) {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span>Winner List</span>
        <span>Name</span>
      </div>
    );
  }

  return str;
};

const parseMoney = (val: string) => {
  if (!val) return 0;
  const str = val.toString().trim();
  const lower = str.toLowerCase();
  if (lower.includes("cr")) {
    const numPart = parseFloat(lower.replace(/[^0-9.]/g, ""));
    if (!isNaN(numPart)) return Math.trunc(numPart * 10000000);
  }
  if (lower.includes("lac") || lower.includes("lakh")) {
    const numPart = parseFloat(lower.replace(/[^0-9.]/g, ""));
    if (!isNaN(numPart)) return Math.trunc(numPart * 100000);
  }
  const parsed = parseFloat(str.replace(/,/g, ""));
  return isNaN(parsed) ? 0 : Math.trunc(parsed);
};

const formatMoney = (val: number) => {
  if (!val) return "0";
  return Math.trunc(val).toLocaleString("en-IN");
};

// Renders the table data into the exact same printable HTML table structure as SingleNoticeClient
function TablePdfPreview({
  tableData,
  title,
  category,
  lotteryDate,
}: {
  tableData: string;
  title: string;
  category?: string;
  lotteryDate?: string;
}) {
  try {
    const v3Data = parseNoticeTableData(tableData);
    let tables: any[] = [];

    if (v3Data.tables && v3Data.tables.length > 0) {
      tables = v3Data.tables.map((table) => {
        const { headers, rows, columnColors } = tableSpecToRowsArray(table);
        return {
          id: table.id,
          type: table.tableType || "LTM",
          officeName: table.title || "",
          subTitle: table.subtitle || "",
          workLocation: table.workLocation || "",
          noticeDateBlock: table.noticeDateBlock || "",
          lastDateBlock: table.lastDateBlock || "",
          lotteryDateBlock: table.lotteryDateBlock || "",
          payOrderTo: table.payOrderTo || v3Data.sharedFooter?.payOrderTo || "",
          moreInfo: table.moreInfo || v3Data.sharedFooter?.moreInfo || "",
          bottomWarning: table.bottomWarning || v3Data.sharedFooter?.bottomWarning || "",
          headers,
          rows,
          headerBgColor: table.headerBgColor,
          columnColors,
          extra: table.extra,
        };
      });
    }

    if (tables.length > 0) {
      tables = sanitizeBijoyDeep(tables);
    }

    const defaultHeaderBg = (category || "").toUpperCase().includes("OTM")
      ? DEFAULT_LIGHT_OTM_HEADER_BG
      : DEFAULT_LIGHT_LTM_HEADER_BG;

    return (
      <div className="space-y-8">
        {tables.map((table: any, tIdx: number) => {
          const resolvedHeaderBg = softenTableColor(table.headerBgColor, defaultHeaderBg);
          const rawHeaders =
            table.headers && table.headers.length > 0
              ? table.headers
              : table.type === "pwd_ltm"
                ? [
                  "Tender ID",
                  "Description",
                  "Location",
                  "AppCost (Tk)",
                  "Solvency (Tk)",
                  "Security (Tk)",
                  "Doc Fees (Tk)",
                  "Last Date & Time",
                ]
                : [];
          const rawRows = table.rows || [];

          const isLotteryResult =
            (category || "").toUpperCase().includes("RESULT") ||
            table.type === "LOTTERY_RESULT";
          const rawWinnerColIdx = rawHeaders.findIndex((h: string) =>
            h.toUpperCase().replace(/\./g, "").includes("WINNER"),
          );
          const hideDraftWinnerCol = !isLotteryResult && rawWinnerColIdx !== -1;
          const excludedColIndices = new Set<number>();
          if (hideDraftWinnerCol && rawWinnerColIdx !== -1) {
            excludedColIndices.add(rawWinnerColIdx);
          }
          if (isLotteryResult) {
            rawHeaders.forEach((h: string, idx: number) => {
              if (isBankCreditColumn(h)) excludedColIndices.add(idx);
            });
          }
          const headers =
            excludedColIndices.size > 0
              ? rawHeaders.filter((_: string, idx: number) => !excludedColIndices.has(idx))
              : rawHeaders;
          const effectiveColumnColors =
            excludedColIndices.size > 0 && Array.isArray(table.columnColors)
              ? table.columnColors.filter((_: string, idx: number) => !excludedColIndices.has(idx))
              : table.columnColors;
          const savedWinnerRowColors: string[] = Array.isArray(table.extra?.winnerRowColors)
            ? table.extra.winnerRowColors
            : [];

          const hasSl = headers.some((h: string) => {
            const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
            return norm === "slno" || norm === "sl";
          });

          const normalizedRows = rawRows.map((row: any) => {
            let arr: string[] = [];
            if (Array.isArray(row)) {
              arr = row;
            } else if (row && typeof row === "object") {
              if (
                table.type === "pwd_ltm" ||
                "tenderId" in row ||
                "description" in row
              ) {
                arr = [
                  row.tenderId || "",
                  row.description || "",
                  row.location || "",
                  row.appCost || "",
                  row.solvency || "",
                  row.security || "",
                  row.docFees || "",
                  row.lastDateTime || row.lastDate || "",
                ];
              } else {
                arr = Object.values(row).map((val) => (val ?? "").toString());
              }
            }
            return excludedColIndices.size > 0
              ? arr.filter((_: string, idx: number) => !excludedColIndices.has(idx))
              : arr;
          });

          const securityColIdx = headers.findIndex((h: string) =>
            h.toLowerCase().includes("security"),
          );
          const docFeesColIdx = headers.findIndex((h: string) => {
            const lower = h.toLowerCase();
            return lower.includes("fee") || lower.includes("price");
          });
          const winnerColIdx = headers.findIndex((h: string) =>
            h.toUpperCase().replace(/\./g, "").includes("WINNER"),
          );
          const pairedRows: Array<{ row: string[]; winnerBg: string }> = normalizedRows.map(
            (row: string[], origIdx: number) => ({
              row,
              winnerBg: savedWinnerRowColors[origIdx] || "",
            }),
          );
          const displayPairedRows = isLotteryResult
            ? sortWinnerPairedRowsFirst(pairedRows, headers, winnerColIdx)
            : sortPairedRowsByTenderIdAsc(pairedRows, headers);
          const displayRows = displayPairedRows.map(
            (item: { row: string[]; winnerBg: string }) => item.row,
          );

          const totalSecurity =
            securityColIdx !== -1
              ? displayRows.reduce(
                (sum: number, r: string[]) => sum + parseMoney(r[securityColIdx]),
                0,
              )
              : 0;
          const totalDocFees =
            docFeesColIdx !== -1
              ? displayRows.reduce(
                (sum: number, r: string[]) => sum + parseMoney(r[docFeesColIdx]),
                0,
              )
              : 0;

          const totalCols = headers.length + (!hasSl ? 1 : 0);
          const fiscalYear = getDynamicFiscalYear(table.noticeDateBlock || null);
          const cleanOfficeName = stripNoticeDepartmentTag(table.officeName);
          const resolvedLotteryDate = isLotteryResult
            ? (table.lotteryDateBlock || lotteryDate || "").trim()
            : "";

          return (
            <div
              key={table.id || tIdx}
              className="pwd-table-block space-y-0 p-0 bg-white relative font-bangla text-black"
            >
              <div className="pwd-scroll-wrapper w-full bg-white relative">
                <div className="watermark-container absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.22] select-none z-20">
                  <img
                    src="/assets/icon/watermark.png"
                    alt="Watermark"
                    className="watermark-img w-[420px] md:w-[500px] h-auto max-h-[85%] object-contain"
                  />
                </div>

                <table className="w-full text-left font-semibold text-black relative z-10">
                  <thead className="text-black">
                    {cleanOfficeName && (
                      <tr key="office-row">
                        <th
                          colSpan={totalCols}
                          className="p-2 md:p-3 font-extrabold text-3xl md:text-5xl text-center text-black bg-white print-office-name"
                          style={{
                            fontFamily: "'Tiro Bangla', serif",
                            backgroundColor: "#ffffff",
                            color: "#000000",
                          }}
                        >
                          {cleanOfficeName}
                        </th>
                      </tr>
                    )}
                    {tIdx === 0 && (table.subTitle || fiscalYear) && (
                      <tr key="subtitle-row">
                        <th
                          colSpan={totalCols}
                          className="p-2 font-bold text-[18px] md:text-[22px] text-center text-black bg-white print-subtitle"
                          style={{
                            backgroundColor: "#ffffff",
                            color: "#000000",
                          }}
                        >
                          {table.subTitle ? `${table.subTitle} ${fiscalYear}` : fiscalYear}
                        </th>
                      </tr>
                    )}
                    {(table.noticeDateBlock || resolvedLotteryDate) && (
                      <tr key="date-row">
                        <th
                          colSpan={totalCols}
                          className="p-0 bg-white date-block-th"
                          style={{
                            padding: "0 !important",
                            backgroundColor: "#ffffff",
                          }}
                        >
                          <div className="flex justify-between items-center w-full m-0 p-0">
                            {isLotteryResult ? (
                              <>
                                {table.noticeDateBlock ? (
                                  <div
                                    className="date-block-badge date-block-badge-left date-block-badge-maroon font-bold text-xs md:text-sm text-left whitespace-nowrap"
                                    style={{
                                      backgroundColor: DATE_BADGE_MAROON_BG,
                                      color: "#000000",
                                      padding: "3px 10px",
                                      borderRight: "1px solid #000000",
                                    }}
                                  >
                                    Egp Published Date : {formatDisplayDate(table.noticeDateBlock)}
                                  </div>
                                ) : (
                                  <div />
                                )}
                                {resolvedLotteryDate ? (
                                  <div
                                    className="date-block-badge date-block-badge-green font-bold text-xs md:text-sm text-right whitespace-nowrap"
                                    style={{
                                      backgroundColor: DATE_BADGE_GREEN_BG,
                                      color: "#000000",
                                      padding: "3px 10px",
                                      borderLeft: "1px solid #000000",
                                    }}
                                  >
                                    Lottery Date : {formatDateOnlyDisplay(resolvedLotteryDate)}
                                  </div>
                                ) : null}
                              </>
                            ) : (
                              <>
                                <div />
                                {table.noticeDateBlock ? (
                                  <div
                                    className="date-block-badge date-block-badge-maroon font-bold text-xs md:text-sm text-right whitespace-nowrap"
                                    style={{
                                      backgroundColor: DATE_BADGE_MAROON_BG,
                                      color: "#000000",
                                      padding: "3px 10px",
                                      borderLeft: "1px solid #000000",
                                    }}
                                  >
                                    Egp Published Date : {formatDisplayDate(table.noticeDateBlock)}
                                  </div>
                                ) : null}
                              </>
                            )}
                          </div>
                        </th>
                      </tr>
                    )}
                    <tr
                      key="headers-row"
                      style={{
                        backgroundColor: resolvedHeaderBg,
                      }}
                    >
                      {!hasSl && (
                        <th
                          className="p-2 font-bold text-[14.8px] capitalize text-center whitespace-nowrap"
                          style={{
                            backgroundColor: resolvedHeaderBg,
                            color: "#000000",
                            textAlign: "center",
                          }}
                        >
                          #
                        </th>
                      )}
                      {headers.map((hdr: string, idx: number) => {
                        const isDesc =
                          (hdr || "").toLowerCase().includes("description") ||
                          (hdr || "").toLowerCase().includes("works");
                        const isTender = (hdr || "")
                          .toLowerCase()
                          .replace(/\s/g, "")
                          .includes("tenderid");
                        const isSl =
                          (hdr || "")
                            .toLowerCase()
                            .replace(/\s/g, "")
                            .includes("slno") ||
                          (hdr || "")
                            .toLowerCase()
                            .replace(/\s/g, "")
                            .includes("sl");
                        const isLocation =
                          (hdr || "").toLowerCase().includes("location");
                        return (
                          <th
                            key={idx}
                            className={`p-2 font-bold text-[14.8px] text-center ${isDesc
                                ? "desc-column w-[32%] min-w-[220px] whitespace-normal"
                                : isLocation
                                  ? "location-column w-[1%] whitespace-nowrap text-center"
                                  : "auto-column"
                              } ${isTender || isSl ? "whitespace-nowrap" : ""}`}
                            style={{
                              backgroundColor: resolvedHeaderBg,
                              color: "#000000",
                            }}
                          >
                            {formatHeaderTitle(hdr, category, table.type)}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {displayPairedRows.map(({ row, winnerBg }: { row: string[]; winnerBg: string }, rIdx: number) => {
                      const isWinnerRow =
                        winnerColIdx !== -1 &&
                        row[winnerColIdx] &&
                        row[winnerColIdx].trim() !== "";
                      const resolvedWinnerCellBg =
                        winnerBg && winnerBg.toLowerCase() !== "#ffffff"
                          ? softenTableColor(winnerBg, "#ffffff", 224)
                          : "#ffffff";
                      return (
                        <tr
                          key={rIdx}
                          className={isLotteryResult || isWinnerRow ? "bg-white font-bold" : ""}
                        >
                          {!hasSl && (
                            <td
                              className="p-3 text-black text-[14.5px] font-bold text-center whitespace-nowrap"
                              style={
                                isLotteryResult || isWinnerRow
                                  ? { backgroundColor: "#ffffff" }
                                  : effectiveColumnColors?.[0]
                                    ? { backgroundColor: softenTableColor(effectiveColumnColors[0], "#ffffff", 232) }
                                    : undefined
                              }
                            >
                              {rIdx + 1}
                            </td>
                          )}
                          {row.map((cell: string, cIdx: number) => {
                            const isDesc =
                              (headers[cIdx] || "")
                                .toLowerCase()
                                .includes("description") ||
                              (headers[cIdx] || "")
                                .toLowerCase()
                                .includes("works");
                            const isTender = (headers[cIdx] || "")
                              .toLowerCase()
                              .replace(/\s/g, "")
                              .includes("tenderid");
                            const isSl =
                              (headers[cIdx] || "")
                                .toLowerCase()
                                .replace(/\s/g, "")
                                .includes("slno") ||
                              (headers[cIdx] || "")
                                .toLowerCase()
                                .replace(/\s/g, "")
                                .includes("sl");
                            const isWinnerCell = cIdx === winnerColIdx;
                            const cellBg = isWinnerCell
                              ? resolvedWinnerCellBg
                              : isLotteryResult || isWinnerRow
                                ? "#ffffff"
                                : softenTableColor(effectiveColumnColors?.[cIdx], "#ffffff", 232);
                            const isSellingDateCol =
                              (headers[cIdx] || "")
                                .toLowerCase()
                                .includes("selling") ||
                              (headers[cIdx] || "")
                                .toLowerCase()
                                .includes("last date");

                            const formattedVal = formatCellValue(
                              cell,
                              headers[cIdx] || "",
                            );

                            const colHdr = (headers[cIdx] || "")
                              .toLowerCase()
                              .trim();
                            const isTenderCol = colHdr
                              .replace(/\s/g, "")
                              .includes("tenderid");
                            const isCenterAlignCol =
                              isTenderCol ||
                              colHdr === "sl.no" ||
                              colHdr === "sl no" ||
                              colHdr === "sl. no" ||
                              colHdr === "sl" ||
                              colHdr.includes("method") ||
                              colHdr.includes("mathod");

                            const isCurrencyAlignCol =
                              colHdr.includes("cost") ||
                              colHdr.includes("price") ||
                              colHdr.includes("fee") ||
                              colHdr.includes("security") ||
                              colHdr.includes("solvency") ||
                              colHdr.includes("credit") ||
                              colHdr.includes("turnover") ||
                              colHdr.includes("turn over") ||
                              colHdr.includes("amount") ||
                              colHdr.includes("similar") ||
                              colHdr.includes("tk");

                            const cellAlignClass =
                              isCenterAlignCol || isWinnerCell
                                ? "text-center"
                                : isCurrencyAlignCol
                                  ? "text-right"
                                  : "text-left";

                            const isCreditCol =
                              colHdr.includes("credit") ||
                              colHdr.includes("solvency") ||
                              colHdr.includes("line");
                            const isLocationCol = colHdr.includes("location");
                            const isNoWrapCell =
                              !isDesc &&
                              !isLocationCol &&
                              !isWinnerCell &&
                              (isTender ||
                                isSl ||
                                isCreditCol ||
                                /^\s*[\d,.]+\s*(?:lac|cr|tk)?\s*$/i.test(formattedVal));

                            return (
                              <td
                                key={cIdx}
                                className={`p-2.5 text-black text-[14.5px] font-semibold ${cellAlignClass} ${isDesc
                                    ? "desc-column w-[32%] min-w-[220px] whitespace-normal text-left"
                                    : isLocationCol
                                      ? "location-column w-[1%] whitespace-nowrap text-center"
                                      : "auto-column"
                                  } ${isNoWrapCell ? "whitespace-nowrap" : ""}`}
                                style={{
                                  backgroundColor: cellBg,
                                  textAlign:
                                    isCenterAlignCol || isLocationCol || isWinnerCell
                                      ? "center"
                                      : isCurrencyAlignCol
                                        ? "right"
                                        : "left",
                                  whiteSpace: isDesc
                                    ? "normal"
                                    : isLocationCol || isNoWrapCell
                                      ? "nowrap"
                                      : undefined,
                                }}
                              >
                                {(() => {
                                  if (isWinnerCell && (formattedVal || isLotteryResult)) {
                                    const effectiveWinnerVal = isSelectedWinnerValue(formattedVal)
                                      ? formattedVal
                                      : PENDING_WINNER_LABEL;
                                    const winnerLines =
                                      formatWinnerNameTwoWordsPerLine(effectiveWinnerVal).split("\n");
                                    return (
                                      <div className="winner-cell flex flex-col items-center text-center leading-tight">
                                        {winnerLines.map((line, lIdx) => (
                                          <span key={lIdx} className="winner-line whitespace-nowrap">
                                            {line}
                                          </span>
                                        ))}
                                      </div>
                                    );
                                  }
                                  if (
                                    isSellingDateCol &&
                                    formattedVal &&
                                    formattedVal !== "N/A"
                                  ) {
                                    const { datePart, timePart } =
                                      getSellingDateDisplay(formattedVal);
                                    return (
                                      <div className="selling-date-cell flex flex-col text-center leading-tight">
                                        <span className="whitespace-nowrap font-semibold text-[14.5px]">
                                          {datePart}
                                        </span>
                                        {timePart ? (
                                          <span className="whitespace-nowrap font-semibold mt-0.5 text-[14.5px]">
                                            {timePart}
                                          </span>
                                        ) : null}
                                      </div>
                                    );
                                  }
                                  if (
                                    isLocationCol &&
                                    formattedVal &&
                                    formattedVal !== "N/A"
                                  ) {
                                    const locationWords = getLocationWords(formattedVal);
                                    return (
                                      <div className="location-cell flex flex-col items-center justify-center text-center leading-tight">
                                        {locationWords.map((word, wIdx) => (
                                          <span key={wIdx} className="location-word whitespace-nowrap">
                                            {word}
                                          </span>
                                        ))}
                                      </div>
                                    );
                                  }
                                  return formattedVal;
                                })()}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}

                    {(securityColIdx !== -1 || docFeesColIdx !== -1) && (
                      <tr
                        className="font-bold text-black total-amount-row"
                        style={{ backgroundColor: LIGHT_TOTAL_ROW_BG }}
                      >
                        {headers.map((hdr: string, idx: number) => {
                          if (idx === 0) {
                            const colSpanCount = Math.min(
                              securityColIdx !== -1
                                ? securityColIdx
                                : docFeesColIdx,
                              headers.length,
                            );
                            return (
                              <td
                                key={idx}
                                className="p-3 text-right text-[16px] font-bold text-black"
                                style={{
                                  backgroundColor: LIGHT_TOTAL_ROW_BG,
                                  textAlign: "right",
                                }}
                                colSpan={colSpanCount + (!hasSl ? 1 : 0)}
                              >
                                Total Amount BD Tk =
                              </td>
                            );
                          }
                          const minTotalColIdx = Math.min(
                            securityColIdx !== -1
                              ? securityColIdx
                              : docFeesColIdx,
                            headers.length,
                          );
                          if (idx < minTotalColIdx) return null;
                          if (idx === securityColIdx) {
                            return (
                              <td
                                key={idx}
                                className="p-3 text-[16px] font-bold text-black text-right"
                                style={{
                                  backgroundColor: LIGHT_TOTAL_ROW_BG,
                                  textAlign: "right",
                                }}
                              >
                                {formatMoney(totalSecurity)}
                              </td>
                            );
                          }
                          if (idx === docFeesColIdx) {
                            return (
                              <td
                                key={idx}
                                className="p-3 text-[16px] font-bold text-black text-right"
                                style={{
                                  backgroundColor: LIGHT_TOTAL_ROW_BG,
                                  textAlign: "right",
                                }}
                              >
                                {formatMoney(totalDocFees)}
                              </td>
                            );
                          }
                          return (
                            <td
                              key={idx}
                              className="p-3"
                              style={{ backgroundColor: LIGHT_TOTAL_ROW_BG }}
                            ></td>
                          );
                        })}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {(table.payOrderTo || true) && (
                <div className="details-footer-block w-full bg-white grid grid-cols-2 text-black">
                  <div className="details-footer-col flex items-stretch p-0">
                    <div
                      className="details-footer-label flex flex-col items-center justify-center px-2.5 py-1.5 text-[12.5px] font-extrabold uppercase tracking-wide flex-shrink-0 text-center leading-tight"
                      style={{
                        backgroundColor: resolvedHeaderBg,
                        color: "#000000",
                      }}
                    >
                      <span className="whitespace-nowrap">BD/PAY</span>
                      <span className="whitespace-nowrap">ORDER TO :</span>
                    </div>
                    <div className="details-footer-text flex-1 flex flex-col justify-center px-2.5 py-1.5 text-[13px] font-bold text-black leading-snug whitespace-pre-line">
                      {resolveDynamicPayOrderTo(table.payOrderTo, [
                        table.officeName,
                        title,
                        table.subTitle,
                      ])}
                    </div>
                  </div>

                  <div className="details-footer-col flex items-stretch p-0">
                    <div
                      className="details-footer-label flex flex-col items-center justify-center px-2.5 py-1.5 text-[12.5px] font-extrabold uppercase tracking-wide flex-shrink-0 text-center leading-tight"
                      style={{
                        backgroundColor: resolvedHeaderBg,
                        color: "#000000",
                      }}
                    >
                      <span className="whitespace-nowrap">CONTACT</span>
                      <span className="whitespace-nowrap">INFORMATION :</span>
                    </div>
                    <div className="details-footer-text flex-1 flex flex-col justify-center px-2.5 py-1.5 text-[12px] font-bold text-black leading-snug">
                      <div className="contact-name-line text-[14.5px] font-extrabold leading-tight">
                        Engr. Md. Shah Alom B.Sc. Engr.(Civil)
                      </div>
                      <div className="contact-info-line contact-phone-line flex items-center gap-1 text-[14px] font-extrabold leading-tight mt-0.5">
                        <Phone size={12} strokeWidth={2.5} className="contact-info-icon flex-shrink-0 text-black" />
                        <span>Mobile No: 01711-805086, 01972-805086</span>
                      </div>
                      <div className="contact-info-line flex items-center gap-1 mt-0.5">
                        <MapPin size={11} strokeWidth={2.5} className="contact-info-icon flex-shrink-0 text-black" />
                        <span>L M B Market 1st Floor, Pabna.</span>
                      </div>
                      <div className="contact-info-line flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Mail size={11} strokeWidth={2.5} className="contact-info-icon flex-shrink-0 text-black" />
                          <span>salomdhaka@gmail.com</span>
                        </span>
                        <span>|</span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Globe size={11} strokeWidth={2.5} className="contact-info-icon flex-shrink-0 text-black" />
                          <span>Web: www.egpbtc.com</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {table.bottomWarning && (
                <div className="warning-footer-block w-full bg-white flex items-stretch p-0 text-black">
                  <div
                    className="warning-footer-label flex items-center justify-center px-3.5 py-2 text-[13.5px] font-extrabold uppercase tracking-wide flex-shrink-0 whitespace-nowrap"
                    style={{
                      backgroundColor: LIGHT_INFO_LABEL_BG,
                      color: "#000000",
                    }}
                  >
                    INFORMATION :
                  </div>
                  <div
                    className="warning-footer-text flex-1 flex items-center px-3 py-1.5 text-[15.5px] font-bold text-red-600 leading-snug font-bangla"
                    style={{ color: "#dc2626", fontFamily: "'Tiro Bangla', serif", fontSize: "15.5px" }}
                  >
                    {table.bottomWarning}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  } catch {
    return null;
  }
}

const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBengaliDigits = (numStr: string | number) =>
  numStr.toString().replace(/\d/g, (d) => bengaliDigits[parseInt(d)]);

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const formatMobileDateParts = (dateStr?: string | null): { top: string; bottom: string } => {
  if (!dateStr || dateStr.trim() === "" || dateStr.trim().toUpperCase() === "N/A") {
    return { top: "N/A", bottom: "" };
  }
  const clean = dateStr.trim().split(/\s+/)[0];
  const dmyMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const monthIdx = parseInt(dmyMatch[2], 10) - 1;
    const year = dmyMatch[3];
    if (monthIdx >= 0 && monthIdx < 12) {
      return { top: `${day} ${SHORT_MONTHS[monthIdx]}`, bottom: year };
    }
  }
  const ymdMatch = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const monthIdx = parseInt(ymdMatch[2], 10) - 1;
    const day = ymdMatch[3].padStart(2, "0");
    if (monthIdx >= 0 && monthIdx < 12) {
      return { top: `${day} ${SHORT_MONTHS[monthIdx]}`, bottom: year };
    }
  }
  return { top: clean, bottom: "" };
};

const getNoticeGroupCount = (tableData?: string | null, _category?: string): number => {
  if (!tableData) return 0;
  try {
    const v3Data = parseNoticeTableData(tableData);
    if (v3Data.tables && v3Data.tables.length > 0) {
      return v3Data.tables.reduce((acc: number, t: any) => {
        const { rows } = tableSpecToRowsArray(t);
        return acc + (rows || []).length;
      }, 0);
    }
  } catch {
    // fallback
  }
  return 0;
};

// -----------------------------------------------
// Download button for table-based notices (matches SingleNoticeClient PDF output 100%)
// -----------------------------------------------
function TableDownloadButton({
  notice,
  className,
}: {
  notice: Notice;
  className: string;
}) {
  const captureRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = React.useState(false);

  const handleDownload = async () => {
    if (!captureRef.current || loading) return;
    setLoading(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas-pro" as any),
        import("jspdf"),
      ]);

      const isLandscape = true;
      const pdfWidth = 297;
      const pdfHeight = 210;
      const targetContainerWidth = 1122;
      const maxPageContentHeight = 740;

      const cleanDate = (notice.date || notice.publishDate || "").replace(/[/\\:*?"<>|]/g, "-").trim();
      const sanitizedTitle = (notice.title || "notice").slice(0, 50).replace(/[/\\:*?"<>|]/g, "-").trim();
      const groupCount = getNoticeGroupCount(notice.tableData, notice.category);
      const groupSuffix = groupCount > 0 ? ` (${toBengaliDigits(groupCount)} গ্রুপ)` : "";
      const methodTag = resolveNoticeMethodTag({
        category: notice.category,
        title: notice.title,
        tableData: notice.tableData,
      });
      const methodSuffix = new RegExp(`\\(${methodTag}\\)`, "i").test(sanitizedTitle)
        ? ""
        : ` (${methodTag})`;
      const fileName = cleanDate
        ? `${sanitizedTitle}-${cleanDate}${groupSuffix}${methodSuffix}.pdf`
        : `${sanitizedTitle}${groupSuffix}${methodSuffix}.pdf`;

      const sourceBlocks = captureRef.current.querySelectorAll(".pwd-table-block");
      if (sourceBlocks.length === 0) {
        setLoading(false);
        return;
      }

      const tempWrapper = document.createElement("div");
      tempWrapper.style.cssText = `
        position: fixed;
        left: -9999px;
        top: 0;
        width: ${targetContainerWidth}px;
        z-index: -9999;
        background: #ffffff;
      `;

      const styleEl = document.createElement("style");
      styleEl.innerHTML = `
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&family=Tiro+Bangla:ital@0;1&family=Albert+Sans:wght@400;600;700&display=swap');
        @font-face {
          font-family: 'SutonnyOMJ';
          src: url('/fonts/SutonnyOMJ.ttf') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: 'SutonnyMJ';
          src: url('/fonts/SutonnyMJ.ttf') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
        *, *:before, *:after {
          box-sizing: border-box !important;
          outline: none !important;
          box-shadow: none !important;
        }
        .pdf-page-box {
          background-color: #ffffff !important;
          background: #ffffff !important;
        }
        .pdf-page-box *, .pdf-page-box *[class], .pdf-page-box *[style] {
          font-family: 'Space Grotesk', 'Tiro Bangla', 'SutonnyOMJ', 'Albert Sans', Arial, sans-serif !important;
          box-shadow: none !important;
          outline: none !important;
        }
        .pdf-page-box .print-office-name, .pdf-page-box .warning-card-content, .pdf-page-box .warning-card-content * {
          font-family: 'Tiro Bangla', serif !important;
        }
        .pdf-page-box .custom-print-header {
          padding-top: 0 !important;
          padding-bottom: 0 !important;
          margin-top: 0 !important;
          margin-bottom: 4px !important;
          line-height: 1 !important;
          border: none !important;
          border-bottom: none !important;
        }
        .pdf-page-box .pdf-company-title {
          color: #dc2626 !important;
        }
        .pdf-page-box .pwd-scroll-wrapper {
          width: 100% !important;
          min-width: 100% !important;
          display: block !important;
          overflow: visible !important;
          background-color: #ffffff !important;
          border: none !important;
        }
        .pdf-page-box table {
          width: 100% !important;
          min-width: 100% !important;
          max-width: 100% !important;
          table-layout: auto !important;
          border-collapse: separate !important;
          border-spacing: 0 !important;
          border: none !important;
          margin: 0 !important;
          background-color: #ffffff !important;
          box-sizing: border-box !important;
        }
        .pdf-page-box thead,
        .pdf-page-box tbody,
        .pdf-page-box tr {
          border: none !important;
        }
        .pdf-page-box th,
        .pdf-page-box thead th,
        .pdf-page-box td,
        .pdf-page-box tbody td,
        .pdf-page-box .print-office-name,
        .pdf-page-box .print-subtitle,
        .pdf-page-box .date-block-th {
          border-top: none !important;
          border-left: none !important;
          border-right: 1px solid #000000 !important;
          border-bottom: 1px solid #000000 !important;
          border-color: #000000 !important;
          padding: 2px 3px !important;
          word-wrap: break-word !important;
          word-break: normal !important;
          overflow-wrap: break-word !important;
          box-sizing: border-box !important;
          outline: none !important;
          box-shadow: none !important;
        }
        .pdf-page-box thead tr:first-child > th,
        .pdf-page-box thead tr:first-child > td,
        .pdf-page-box table > tbody:first-child > tr:first-child > th,
        .pdf-page-box table > tbody:first-child > tr:first-child > td {
          border-top: 1px solid #000000 !important;
        }
        .pdf-page-box tr > th:first-child,
        .pdf-page-box tr > td:first-child {
          border-left: 1px solid #000000 !important;
        }
        .pdf-page-box .print-office-name {
          font-size: 16pt !important;
          text-align: center !important;
          font-weight: bold !important;
          background-color: #ffffff !important;
          background: #ffffff !important;
          color: #000000 !important;
          padding: 2px 4px !important;
          filter: none !important;
        }
        .pdf-page-box .print-subtitle {
          font-size: 12.5px !important;
          text-align: center !important;
          font-weight: bold !important;
          background-color: #ffffff !important;
          background: #ffffff !important;
          color: #000000 !important;
          padding: 2px 4px !important;
          filter: none !important;
        }
        .pdf-page-box th,
        .pdf-page-box th *,
        .pdf-page-box thead th,
        .pdf-page-box thead th * {
          color: #000000 !important;
        }
        .pdf-page-box th:not(.print-office-name):not(.print-subtitle):not(.date-block-th) {
          font-size: 14.8px !important;
          font-weight: 700 !important;
          line-height: 1.2 !important;
          color: #000000 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .pdf-page-box td {
          color: #000000 !important;
          font-size: 14.5px !important;
          font-weight: 500 !important;
          line-height: 1.25 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .pdf-page-box .auto-column {
          white-space: nowrap !important;
          width: 1% !important;
        }
        .pdf-page-box .location-column {
          white-space: nowrap !important;
          width: 1% !important;
          min-width: 0 !important;
          max-width: none !important;
          text-align: center !important;
          line-height: 1.2 !important;
        }
        .pdf-page-box th.location-column {
          font-size: 14.8px !important;
        }
        .pdf-page-box td.location-column {
          font-size: 14.5px !important;
        }
        .pdf-page-box .location-cell {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          text-align: center !important;
          line-height: 1.2 !important;
        }
        .pdf-page-box .location-word {
          display: block !important;
          white-space: nowrap !important;
          font-size: 14.5px !important;
          line-height: 1.2 !important;
        }
        .pdf-page-box .winner-cell {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          text-align: center !important;
          line-height: 1.25 !important;
        }
        .pdf-page-box .winner-line {
          display: block !important;
          white-space: nowrap !important;
          font-size: 14.5px !important;
          line-height: 1.25 !important;
        }
        .pdf-page-box .desc-column {
          white-space: normal !important;
          width: auto !important;
          min-width: 150px !important;
          word-wrap: break-word !important;
          word-break: normal !important;
          line-height: 1.25 !important;
        }
        .pdf-page-box th.desc-column {
          font-size: 14.8px !important;
        }
        .pdf-page-box td.desc-column {
          font-size: 14.5px !important;
          line-height: 1.25 !important;
        }
        .pdf-page-box .date-block-th {
          padding: 0 !important;
          background-color: #ffffff !important;
          filter: none !important;
        }
        .pdf-page-box .date-block-th .date-block-badge,
        .pdf-page-box .date-block-th .date-block-badge * {
          color: #000000 !important;
        }
        .pdf-page-box .date-block-badge {
          margin: 0 !important;
          padding: 1.5px 6px !important;
          font-size: 11px !important;
          font-weight: 700 !important;
          color: #000000 !important;
          display: inline-block !important;
          border-left: 1px solid #000000 !important;
          border-top: none !important;
          border-right: none !important;
          border-bottom: none !important;
        }
        .pdf-page-box .date-block-badge-maroon {
          background-color: ${DATE_BADGE_MAROON_BG} !important;
          color: #000000 !important;
        }
        .pdf-page-box .date-block-badge-green {
          background-color: ${DATE_BADGE_GREEN_BG} !important;
          color: #000000 !important;
        }
        .pdf-page-box .date-block-badge-left {
          border-left: none !important;
          border-right: 1px solid #000000 !important;
        }
        .pdf-page-box .selling-date-cell, .selling-date-cell, .pdf-page-box .selling-date-cell *, .selling-date-cell * {
          font-size: 14.5px !important;
          line-height: 1.2 !important;
          white-space: nowrap !important;
        }
        .pdf-page-box .footer-card-label svg, .pdf-page-box .warning-card-label svg {
          width: 16px !important;
          height: 16px !important;
          display: inline-block !important;
          vertical-align: middle !important;
          flex-shrink: 0 !important;
        }
        .pdf-page-box .total-amount-row, .pdf-page-box .total-amount-row td {
          background-color: ${LIGHT_TOTAL_ROW_BG} !important;
          font-size: 16px !important;
          font-weight: 700 !important;
          color: #000000 !important;
        }
        .pdf-page-box .subtitle-row-inner {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          width: 100% !important;
          gap: 8px !important;
          padding: 0 4px !important;
        }
        .pdf-page-box .subtitle-spacer {
          width: 130px !important;
          display: inline-block !important;
          flex-shrink: 0 !important;
        }
        .pdf-page-box .subtitle-fy-label {
          font-size: 13px !important;
          font-weight: 700 !important;
          color: #000000 !important;
          white-space: nowrap !important;
          text-align: right !important;
          flex-shrink: 0 !important;
        }
        .pdf-page-box .details-footer-block {
          width: 100% !important;
          min-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          border-top: none !important;
          border-left: 1px solid #000000 !important;
          border-right: 1px solid #000000 !important;
          border-bottom: 1px solid #000000 !important;
          outline: none !important;
          box-shadow: none !important;
          box-sizing: border-box !important;
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          background-color: #ffffff !important;
          background: #ffffff !important;
        }
        .pdf-page-box .details-footer-col {
          padding: 0 !important;
          margin: 0 !important;
          display: flex !important;
          align-items: stretch !important;
          box-sizing: border-box !important;
          border: none !important;
        }
        .pdf-page-box .details-footer-col:first-child {
          border-right: 1px solid #000000 !important;
        }
        .pdf-page-box .details-footer-label {
          width: fit-content !important;
          min-width: 0 !important;
          flex-shrink: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          text-align: center !important;
          padding: 4px 8px !important;
          border-right: 1px solid #000000 !important;
          font-size: 12.5px !important;
          font-weight: 800 !important;
          text-transform: uppercase !important;
          white-space: nowrap !important;
          line-height: 1.2 !important;
          color: #000000 !important;
          box-sizing: border-box !important;
        }
        .pdf-page-box .details-footer-text, .pdf-page-box .details-footer-text * {
          font-size: 12px !important;
          font-weight: 700 !important;
          line-height: 1.3 !important;
          color: #000000 !important;
        }
        .pdf-page-box .details-footer-text .contact-name-line,
        .pdf-page-box .details-footer-text .contact-name-line * {
          font-size: 14px !important;
          font-weight: 800 !important;
          line-height: 1.25 !important;
        }
        .pdf-page-box .details-footer-text .contact-phone-line,
        .pdf-page-box .details-footer-text .contact-phone-line * {
          font-size: 13.5px !important;
          font-weight: 800 !important;
          line-height: 1.25 !important;
        }
        .pdf-page-box .details-footer-text {
          flex: 1 !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: center !important;
          padding: 4px 8px !important;
          box-sizing: border-box !important;
        }
        .pdf-page-box .contact-info-line {
          display: flex !important;
          align-items: center !important;
          gap: 4px !important;
        }
        .pdf-page-box .contact-info-icon,
        .pdf-page-box .details-footer-text svg.contact-info-icon {
          width: 11px !important;
          height: 11px !important;
          min-width: 11px !important;
          min-height: 11px !important;
          display: inline-block !important;
          vertical-align: middle !important;
          flex-shrink: 0 !important;
          color: #000000 !important;
          stroke: #000000 !important;
        }
        .pdf-page-box .warning-footer-block {
          width: 100% !important;
          min-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          border-top: none !important;
          border-left: 1px solid #000000 !important;
          border-right: 1px solid #000000 !important;
          border-bottom: 1px solid #000000 !important;
          outline: none !important;
          box-shadow: none !important;
          box-sizing: border-box !important;
          display: flex !important;
          align-items: stretch !important;
          background-color: #ffffff !important;
          background: #ffffff !important;
        }
        .pdf-page-box .warning-footer-label {
          width: auto !important;
          min-width: 0 !important;
          flex-shrink: 0 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding: 5px 12px !important;
          background-color: ${LIGHT_INFO_LABEL_BG} !important;
          border-right: 1px solid #000000 !important;
          font-size: 13px !important;
          font-weight: 800 !important;
          text-transform: uppercase !important;
          white-space: nowrap !important;
          color: #000000 !important;
          box-sizing: border-box !important;
        }
        .pdf-page-box .warning-footer-text, .pdf-page-box .warning-footer-text * {
          font-size: 15.5px !important;
          font-weight: 700 !important;
          line-height: 1.35 !important;
          color: #dc2626 !important;
          font-family: 'Tiro Bangla', serif !important;
        }
        .pdf-page-box .warning-footer-text {
          flex: 1 !important;
          display: flex !important;
          align-items: center !important;
          padding: 5px 10px !important;
          box-sizing: border-box !important;
        }
      `;
      tempWrapper.appendChild(styleEl);
      document.body.appendChild(tempWrapper);

      const createPageElement = () => {
        const pageDiv = document.createElement("div");
        pageDiv.className = "pdf-page-box";
        pageDiv.style.cssText = `
          width: ${targetContainerWidth}px;
          min-height: auto;
          box-sizing: border-box;
          padding: 6px 14px 14px 14px;
          background: #ffffff;
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          align-items: stretch;
          margin-bottom: 20px;
        `;

        const topBar = document.createElement("div");
        topBar.className = "custom-print-header";
        topBar.style.cssText = "display: flex; justify-content: space-between; align-items: center; width: 100%; padding: 0; margin-top: 0; margin-bottom: 4px; line-height: 1; font-family: 'Space Grotesk', 'Tiro Bangla', 'SutonnyOMJ', 'Albert Sans', Arial, sans-serif; border: none !important; border-bottom: none !important;";
        topBar.innerHTML = `
          <div class="pdf-page-num" style="width: 30%; text-align: left; font-size: 11px; font-weight: bold; color: #000000; line-height: 1;">Page 1</div>
          <div class="pdf-company-title" style="width: 40%; text-align: center; font-size: 11px; font-weight: bold; color: #dc2626; line-height: 1;">S. Alom EGP Tender & Consultant</div>
          <div style="width: 30%; text-align: right; font-size: 11px; color: #000000; font-weight: bold; line-height: 1;">Print: ${getFormattedPrintDateTime()}</div>
        `;
        pageDiv.appendChild(topBar);
        return pageDiv;
      };

      const pages: HTMLElement[] = [];

      sourceBlocks.forEach((block, blockIdx) => {
        const originalTable = block.querySelector("table");
        const originalThead = originalTable?.querySelector("thead");
        const originalTbody = originalTable?.querySelector("tbody");
        const originalRows = Array.from(originalTbody?.children || []).filter(
          (el) =>
            el.tagName === "TR" &&
            !el.querySelector(".print-office-name, .print-subtitle, .date-block-th, th")
        ) as HTMLTableRowElement[];

        const totalsRow = originalRows.find((r) => r.classList.contains("total-amount-row"));
        const dataRows = originalRows.filter((r) => !r.classList.contains("total-amount-row"));

        const footerElements = Array.from(block.querySelectorAll(".details-footer-block, .warning-footer-block")) as HTMLElement[];

        const createTableOnPage = (targetPage: HTMLElement, isFirstPage: boolean) => {
          // Ensure targetPage doesn't already have an empty table wrapper
          const existingWrappers = Array.from(targetPage.querySelectorAll(".pwd-scroll-wrapper"));
          existingWrappers.forEach((w) => {
            if (w.querySelectorAll("tbody tr").length === 0) {
              w.remove();
            }
          });

          const tableContainer = document.createElement("div");
          tableContainer.className = "pwd-scroll-wrapper relative";
          tableContainer.style.cssText = "width: 100% !important; min-width: 100% !important; overflow: visible; position: relative;";

          const watermark = document.createElement("div");
          watermark.className = "watermark-container";
          watermark.style.cssText = "position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; opacity: 0.22; z-index: 20;";
          watermark.innerHTML = `<img src="/assets/icon/watermark.png" style="width: 460px; height: auto; object-fit: contain;" />`;
          tableContainer.appendChild(watermark);

          const newTable = document.createElement("table");
          newTable.className = "w-full text-left font-semibold text-black relative z-10";
          newTable.style.cssText = "width: 100% !important; min-width: 100% !important; border-collapse: separate !important; border-spacing: 0 !important; border: none !important; table-layout: auto !important;";

          if (originalThead) {
            const clonedThead = originalThead.cloneNode(true) as HTMLTableSectionElement;
            const seenRowTypes = new Set<string>();
            Array.from(clonedThead.children).forEach((tr) => {
              if (tr.tagName !== "TR") return;
              let rowType = "col-headers";
              if (tr.querySelector(".print-office-name")) rowType = "office-name";
              else if (tr.querySelector(".print-subtitle")) rowType = "sub-title";
              else if (tr.querySelector(".date-block-th")) rowType = "date-block";
              if (!isFirstPage && rowType === "sub-title") {
                tr.remove();
                return;
              }
              if (seenRowTypes.has(rowType)) {
                tr.remove();
              } else {
                seenRowTypes.add(rowType);
              }
            });
            newTable.appendChild(clonedThead);
          }

          const newTbody = document.createElement("tbody");
          newTable.appendChild(newTbody);

          tableContainer.appendChild(newTable);
          targetPage.appendChild(tableContainer);

          return { tableContainer, newTable, newTbody };
        };

        let currentPage = createPageElement();
        tempWrapper.appendChild(currentPage);
        pages.push(currentPage);

        let { newTbody } = createTableOnPage(currentPage, blockIdx === 0);

        dataRows.forEach((row) => {
          const clonedRow = row.cloneNode(true) as HTMLTableRowElement;
          newTbody.appendChild(clonedRow);

          if (newTbody.children.length > 1 && currentPage.offsetHeight > maxPageContentHeight + 45) {
            newTbody.removeChild(clonedRow);

            currentPage = createPageElement();
            tempWrapper.appendChild(currentPage);
            pages.push(currentPage);

            const nextTable = createTableOnPage(currentPage, false);
            newTbody = nextTable.newTbody;
            newTbody.appendChild(clonedRow);
          }
        });

        if (totalsRow) {
          const clonedTotals = totalsRow.cloneNode(true) as HTMLTableRowElement;
          newTbody.appendChild(clonedTotals);
          if (newTbody.children.length > 1 && currentPage.offsetHeight > maxPageContentHeight + 45) {
            newTbody.removeChild(clonedTotals);
            currentPage = createPageElement();
            tempWrapper.appendChild(currentPage);
            pages.push(currentPage);

            const nextTable = createTableOnPage(currentPage, false);
            newTbody = nextTable.newTbody;
            newTbody.appendChild(clonedTotals);
          }
        }

        footerElements.forEach((footerEl) => {
          const clonedFooter = footerEl.cloneNode(true) as HTMLElement;
          currentPage.appendChild(clonedFooter);

          if (currentPage.offsetHeight > maxPageContentHeight + 45) {
            currentPage.removeChild(clonedFooter);
            currentPage = createPageElement();
            tempWrapper.appendChild(currentPage);
            pages.push(currentPage);
            clonedFooter.style.setProperty("border-top", "1px solid #000000", "important");
            currentPage.appendChild(clonedFooter);
          }
        });
      });

      if (typeof document !== "undefined" && (document as any).fonts) {
        await (document as any).fonts.ready;
      }

      const pdf = new (jsPDF as any)(isLandscape ? "l" : "p", "mm", "a4");

      for (let i = 0; i < pages.length; i++) {
        const pageEl = pages[i];
        pageEl.style.minHeight = `${maxPageContentHeight + 40}px`;
        const pageNumEl = pageEl.querySelector(".pdf-page-num");
        if (pageNumEl) {
          if (i === 0) {
            pageNumEl.innerHTML = `Page 1 <span style="font-size: 9px; font-weight: 600; color: #334155; margin-left: 4px;">(Total Page: ${pages.length})</span>`;
          } else {
            pageNumEl.textContent = `Page ${i + 1}`;
          }
        }

        const tableEl = pageEl.querySelector("table");
        if (tableEl) {
          const tableWidth = Math.max(tableEl.offsetWidth, tableEl.scrollWidth);
          const scrollWrapper = pageEl.querySelector(".pwd-scroll-wrapper") as HTMLElement;
          const topBar = pageEl.querySelector(".custom-print-header") as HTMLElement;
          const footerBlocks = pageEl.querySelectorAll(".details-footer-block, .warning-footer-block");

          const neededPageWidth = tableWidth + 28;
          if (neededPageWidth > targetContainerWidth) {
            pageEl.style.width = `${neededPageWidth}px`;
            if (scrollWrapper) {
              scrollWrapper.style.width = `${tableWidth}px`;
              scrollWrapper.style.minWidth = `${tableWidth}px`;
              scrollWrapper.style.maxWidth = `${tableWidth}px`;
            }
            if (topBar) {
              topBar.style.width = `${tableWidth}px`;
              topBar.style.minWidth = `${tableWidth}px`;
              topBar.style.maxWidth = `${tableWidth}px`;
            }
            footerBlocks.forEach((f: any) => {
              f.style.width = `${tableWidth}px`;
              f.style.minWidth = `${tableWidth}px`;
              f.style.maxWidth = `${tableWidth}px`;
            });
          } else {
            const innerWidth = targetContainerWidth - 28;
            if (scrollWrapper) {
              scrollWrapper.style.width = `${innerWidth}px`;
              scrollWrapper.style.minWidth = `${innerWidth}px`;
              scrollWrapper.style.maxWidth = `${innerWidth}px`;
            }
            tableEl.style.width = `${innerWidth}px`;
            tableEl.style.minWidth = `${innerWidth}px`;
            tableEl.style.maxWidth = `${innerWidth}px`;
            if (topBar) {
              topBar.style.width = `${innerWidth}px`;
              topBar.style.minWidth = `${innerWidth}px`;
              topBar.style.maxWidth = `${innerWidth}px`;
            }
            footerBlocks.forEach((f: any) => {
              f.style.width = `${innerWidth}px`;
              f.style.minWidth = `${innerWidth}px`;
              f.style.maxWidth = `${innerWidth}px`;
            });
          }
        }

        pageEl.querySelectorAll("*").forEach((el: any) => {
          if (el.style) {
            el.style.outline = "none";
            el.style.boxShadow = "none";
          }
        });
        pageEl
          .querySelectorAll(
            "thead th:not(.date-block-th), thead th:not(.date-block-th) *, .details-footer-label, .details-footer-label *, .warning-footer-label, .warning-footer-label *"
          )
          .forEach((el: any) => {
            if (el.style) {
              el.style.setProperty("color", "#000000", "important");
            }
            if (el.tagName && (el.tagName.toLowerCase() === "svg" || el.closest?.("svg"))) {
              el.setAttribute("stroke", "#000000");
              if (el.style) {
                el.style.setProperty("stroke", "#000000", "important");
              }
            }
          });
        pageEl
          .querySelectorAll(".date-block-badge, .date-block-badge *")
          .forEach((el: any) => {
            if (el.style) {
              el.style.setProperty("color", "#000000", "important");
            }
          });

        const canvas = await (html2canvas as any)(pageEl, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
        });
        const imgData = canvas.toDataURL("image/jpeg", 0.98);
        if (i > 0) {
          pdf.addPage();
        }
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, pdfWidth, pdfHeight, "F");
        pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      }

      pdf.save(fileName);
      document.body.removeChild(tempWrapper);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("PDF generation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Hidden off-screen capture area */}
      <div
        style={{
          position: "fixed",
          left: "-9999px",
          top: "-9999px",
          width: "1122px",
          color: "#000000",
          backgroundColor: "#ffffff",
          zIndex: -1,
        }}
      >
        <div ref={captureRef} className="bg-white text-black">
          <TablePdfPreview
            tableData={notice.tableData!}
            title={notice.title}
            category={notice.category}
            lotteryDate={notice.lotteryDate}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        disabled={loading}
        className={className}
        title="Download PDF"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
        ) : (
          <i className="fa-solid fa-download"></i>
        )}
      </button>
    </>
  );
}

// -----------------------------------------------
// Main NoticeTable component
// -----------------------------------------------
const NoticeTable: React.FC<NoticeTableProps> = ({ notices, category }) => {
  const { isBn } = useLanguage();
  // Determine which date columns to display based on active tab/category
  const currentCategory = category || (notices.length > 0 ? notices[0].category : null);
  const normalizedCategory = (currentCategory || "").toLowerCase().trim();
  const isLotteryPendingTab =
    normalizedCategory === "lottery pending" ||
    normalizedCategory === "lottery_pending";
  const isLotteryResultTab =
    normalizedCategory === "lottery result" ||
    normalizedCategory === "lottery_result";

  // Show Publish Date for Live LTM, Live OTM, Lottery Pending, and Lottery Result tabs
  const showPublishDate = currentCategory
    ? normalizedCategory === "otm" ||
      normalizedCategory === "ltm" ||
      isLotteryPendingTab ||
      isLotteryResultTab
    : true; // Default to true if not specified and notices array is empty

  // Show Lottery Date ONLY for Lottery Result tab (never for Lottery Pending)
  const isLotteryResult =
    !isLotteryPendingTab &&
    (isLotteryResultTab ||
      (notices.length > 0 &&
        notices.some(
          (n) =>
            n.category === "Lottery Result" ||
            (n.category !== "Lottery Pending" &&
              n.lotteryDate &&
              n.lotteryDate.trim() !== ""),
        )));

  // Check if a notice can provide a download (either via fileUrl or via client-side PDF generation from tableData)
  const canDownload = (notice: Notice) => {
    if (notice.fileUrl) return true;
    if (notice.tableData) return true;
    return Boolean(notice.id);
  };

  const desktopDownloadBtn = (notice: Notice) => {
    const cls = "bg-text-1 !text-secondary px-3 py-[4px] rounded-lg font-bold text-[12.5px] uppercase hover:bg-primary transition shadow-sm flex items-center gap-1.5 cursor-pointer";
    if (notice.tableData) {
      return <TableDownloadButton notice={notice} className={cls} />;
    }
    if (notice.fileUrl) {
      const downloadName = buildNoticeDownloadFilename({
        title: notice.title,
        year: notice.year,
        date: notice.date,
        publishDate: notice.publishDate,
        filePath: notice.fileUrl,
        category: notice.category,
        tableData: notice.tableData,
      });
      const downloadHref = resolveNoticeFileUrl(notice.fileUrl, downloadName);
      return (
        <a href={downloadHref} download={downloadName} className={cls} title="Download File">
          <i className="fa-solid fa-download"></i>
        </a>
      );
    }
    return (
      <Link href={`/egp-notice/${notice.id}`} className={cls} title="Download PDF">
        <i className="fa-solid fa-download"></i>
      </Link>
    );
  };

  const mobileDownloadBtn = (notice: Notice) => {
    const cls = "bg-text-1 !text-secondary hover:!text-black hover:bg-primary p-3 rounded-xl font-bold text-[13.5px] uppercase flex items-center justify-center aspect-square shadow-sm active:scale-95 transition-all cursor-pointer";
    if (notice.tableData) {
      return <TableDownloadButton notice={notice} className={cls} />;
    }
    if (notice.fileUrl) {
      const downloadName = buildNoticeDownloadFilename({
        title: notice.title,
        year: notice.year,
        date: notice.date,
        publishDate: notice.publishDate,
        filePath: notice.fileUrl,
        category: notice.category,
        tableData: notice.tableData,
      });
      const downloadHref = resolveNoticeFileUrl(notice.fileUrl, downloadName);
      return (
        <a href={downloadHref} download={downloadName} className={cls} title="Download File">
          <i className="fa-solid fa-download"></i>
        </a>
      );
    }
    return (
      <Link href={`/egp-notice/${notice.id}`} className={cls} title="Download PDF">
        <i className="fa-solid fa-download"></i>
      </Link>
    );
  };

  const titleColWidthClass = "w-full min-w-[260px]";

  const pendingColWidthClass = "w-[1%] min-w-[126px] whitespace-nowrap";

  const deptColWidthClass = "w-[1%] min-w-[130px] whitespace-nowrap";

  const dateColWidthClass = "w-[1%] min-w-[118px] whitespace-nowrap";

  const actionColWidthClass = "w-[1%] min-w-[152px] whitespace-nowrap";

  const desktopEmptyColSpan =
    5 + (showPublishDate ? 1 : 0) + (isLotteryResult ? 2 : 0);

  return (
    <div className="rounded-2xl border border-emerald-200/90 shadow-md shadow-emerald-950/5 bg-white/88 backdrop-blur-xs overflow-hidden">
      {/* Desktop View: Compact Standard Table (15 rows visible on screen + vertical column borders) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[980px] text-left border-collapse table-auto">
          <thead>
            <tr className="bg-shade-1/95 border-b border-emerald-200/90">
              <th className="py-[7px] px-3 font-bold text-[14.5px] uppercase w-[1%] min-w-[54px] whitespace-nowrap text-center border-r border-emerald-200/80">
                #
              </th>
              <th className={`py-[7px] px-3 font-bold text-[14.5px] border-r border-emerald-200/80 ${titleColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                {isBn ? "প্রতিষ্ঠান / নোটিশের শিরোনাম" : "Procuring Entity / Title"}
              </th>
              {isLotteryResult && (
                <th className={`py-[7px] px-2.5 font-bold text-[14.5px] text-center border-r border-emerald-200/80 ${pendingColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                  {isBn ? "লটারী পেন্ডিং" : "Lottery Pending"}
                </th>
              )}
              <th className={`py-[7px] px-3 font-bold text-[14.5px] text-center border-r border-emerald-200/80 ${deptColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                {isBn ? "দপ্তর" : "Department"}
              </th>
              {showPublishDate && (
                <th className={`py-[7px] px-2.5 font-bold text-[14.5px] text-center border-r border-emerald-200/80 ${dateColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                  {isBn ? "প্রকাশের তারিখ" : "Publish Date"}
                </th>
              )}
              <th className={`py-[7px] px-2.5 font-bold text-[14.5px] text-center border-r border-emerald-200/80 ${dateColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                {isBn ? "শেষ তারিখ" : "Last Date"}
              </th>
              {isLotteryResult && (
                <th className={`py-[7px] px-2.5 font-bold text-[14.5px] text-center border-r border-emerald-200/80 ${dateColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                  {isBn ? "লটারীর তারিখ" : "Lottery Date"}
                </th>
              )}
              <th className={`py-[7px] px-3 font-bold text-[14.5px] text-center ${actionColWidthClass} ${isBn ? "font-bangla" : "uppercase"}`}>
                {isBn ? "অ্যাকশন" : "Action"}
              </th>
            </tr>
          </thead>
          <tbody>
            {notices.length > 0 ? (
              notices.map((notice, index) => {
                const deptLabel = extractNoticeDepartmentWithPlace(
                  notice.title,
                  notice.tableData,
                  isBn,
                );
                const cleanTitle = stripNoticeDepartmentTag(notice.title);
                const lotteryPendingCount = isLotteryResult
                  ? getNoticeLotteryPendingCount(notice.tableData)
                  : 0;
                return (
                <tr
                  key={notice.id}
                  className={`border-b border-emerald-200/70 last:border-b-0 hover:bg-emerald-50/70 transition-colors single_notice ${
                    index % 2 === 0 ? "bg-white/90" : "bg-slate-50/85"
                  }`}
                >
                  <td className="py-[4.5px] px-3 text-text-2 font-semibold text-[14.5px] text-center whitespace-nowrap border-r border-emerald-200/70">{index + 1}</td>
                  <td className="py-[4.5px] px-3 border-r border-emerald-200/70">
                    <h4 className="text-text-1 font-semibold leading-tight font-bangla text-[17px] lg:text-[18.5px] flex items-center flex-wrap gap-1.5">
                      <span>{cleanTitle}</span>
                      {(() => {
                        const grpCount = getNoticeGroupCount(notice.tableData, notice.category);
                        if (grpCount > 0) {
                          return (
                            <span className="inline-flex items-center text-emerald-900 bg-emerald-50/95 border border-emerald-200/90 px-2 py-[1px] rounded-md text-[12.5px] lg:text-[13px] leading-[1.3] font-bold font-bangla">
                              {toBengaliDigits(grpCount)} গ্রুপ
                            </span>
                          );
                        }
                        return null;
                      })()}
                    </h4>
                  </td>
                  {isLotteryResult && (
                    <td className="py-[4.5px] px-2.5 text-center whitespace-nowrap border-r border-emerald-200/70">
                      {lotteryPendingCount > 0 ? (
                        <span className={`inline-flex items-center justify-center px-2.5 py-[2px] rounded-md bg-rose-50 border border-rose-200/90 text-rose-700 font-bold text-[12px] lg:text-[12.5px] whitespace-nowrap leading-snug tracking-wide ${isBn ? "font-bangla" : "uppercase"}`}>
                          {isBn
                            ? `${toBengaliDigits(lotteryPendingCount)}টি পেন্ডিং`
                            : `${lotteryPendingCount} Nos Pending`}
                        </span>
                      ) : null}
                    </td>
                  )}
                  <td className="py-[4.5px] px-3 text-center whitespace-nowrap border-r border-emerald-200/70">
                    <span className="inline-flex items-center justify-center px-2.5 py-[2px] rounded-md bg-emerald-50/95 border border-emerald-200/90 text-emerald-900 font-bold text-[12.5px] lg:text-[13px] whitespace-nowrap leading-snug tracking-wide font-bangla">
                      {deptLabel}
                    </span>
                  </td>
                  {showPublishDate && (
                    <td className="py-[4.5px] px-2.5 text-center whitespace-nowrap border-r border-emerald-200/70">
                      <div className="inline-block bg-shade-1 px-3 py-[2px] rounded-full border border-primary/25 text-text-2 text-[13.5px] lg:text-[14px] font-bold whitespace-nowrap leading-snug">
                        {notice.publishDate || "N/A"}
                      </div>
                    </td>
                  )}
                  <td className="py-[4.5px] px-2.5 text-center whitespace-nowrap border-r border-emerald-200/70">
                    <div className="inline-block bg-shade-1 px-3 py-[2px] rounded-full border border-primary/25 text-text-2 text-[13.5px] lg:text-[14px] font-bold whitespace-nowrap leading-snug">
                      {notice.date}
                    </div>
                  </td>
                  {isLotteryResult && (
                    <td className="py-[4.5px] px-2.5 text-center whitespace-nowrap border-r border-emerald-200/70">
                      <div className="inline-block bg-shade-1 px-3 py-[2px] rounded-full border border-primary/25 text-emerald-700 text-[13.5px] lg:text-[14px] font-bold bg-green-50/70 whitespace-nowrap leading-snug">
                        {notice.lotteryDate || "N/A"}
                      </div>
                    </td>
                  )}
                  <td className="py-[4.5px] px-3 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-2">
                      <Link
                        href={`/egp-notice/${notice.id}`}
                        className={`bg-primary hover:!text-secondary !text-white px-3.5 py-[4px] rounded-lg font-bold text-[12.5px] hover:bg-text-1 transition shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${isBn ? "font-bangla" : "uppercase"}`}
                      >
                        <i className="fa-solid fa-eye"></i> {isBn ? "দেখুন" : "View"}
                      </Link>
                      {canDownload(notice) && desktopDownloadBtn(notice)}
                    </div>
                  </td>
                </tr>
                );
              })
            ) : (
              <tr>
                  <td
                    colSpan={desktopEmptyColSpan}
                    className={`p-10 text-center text-text-2 font-medium italic text-[15.5px] ${isBn ? "font-bangla not-italic" : ""}`}
                  >
                    {isBn ? "এই ক্যাটাগরিতে কোনো নোটিশ পাওয়া যায়নি।" : "No notices found in this category."}
                  </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile View: Clean 4-Column Responsive Table (#, Procuring Entity, Last Date, Action) */}
      <div className="md:hidden">
        <table className="w-full border-collapse table-fixed">
          <thead>
            <tr className="bg-emerald-100/80 border-b border-emerald-300/80 text-slate-900">
              <th className="w-[32px] py-2 px-1 text-center font-bold text-[12.5px] border-r border-emerald-300/75">
                #
              </th>
              <th className={`py-2 px-2 text-center font-bold text-[12.5px] border-r border-emerald-300/75 ${isBn ? "font-bangla" : ""}`}>
                {isBn ? "প্রতিষ্ঠান / শিরোনাম" : "Procuring Entity"}
              </th>
              <th className={`w-[74px] py-2 px-1 text-center font-bold text-[12px] leading-tight border-r border-emerald-300/75 ${isBn ? "font-bangla" : ""}`}>
                {isBn ? (
                  <>শেষ<br />তারিখ</>
                ) : (
                  <>Last<br />Date</>
                )}
              </th>
              <th className={`w-[62px] py-2 px-1 text-center font-bold text-[12px] ${isBn ? "font-bangla" : ""}`}>
                {isBn ? "দেখুন" : "Action"}
              </th>
            </tr>
          </thead>
          <tbody>
            {notices.length > 0 ? (
              notices.map((notice, index) => {
                const grpCount = getNoticeGroupCount(notice.tableData, notice.category);
                const mobilePendingCount = isLotteryResult
                  ? getNoticeLotteryPendingCount(notice.tableData)
                  : 0;
                const mobileDate = formatMobileDateParts(notice.date);
                return (
                  <tr
                    key={notice.id}
                    className={`border-b border-emerald-200/80 last:border-b-0 ${
                      index % 2 === 0 ? "bg-white/95" : "bg-slate-50/90"
                    }`}
                  >
                    <td className="py-2 px-1 text-center font-bold text-slate-800 text-[13px] font-bangla border-r border-emerald-200/80 align-middle">
                      {toBengaliDigits(index + 1)}
                    </td>
                    <td className="py-2 px-2 text-left border-r border-emerald-200/80 align-middle">
                      <span className="text-slate-900 font-semibold font-bangla text-[14.5px] leading-[1.35] break-words">
                        {stripNoticeDepartmentTag(notice.title)}
                        {grpCount > 0 ? (
                          <span className="ml-1 font-bold text-emerald-800">
                            {toBengaliDigits(grpCount)} গ্রুপ
                          </span>
                        ) : null}
                        {mobilePendingCount > 0 ? (
                          <span className={`ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10.5px] leading-none align-middle ${isBn ? "font-bangla" : "uppercase"}`}>
                            {isBn
                              ? `${toBengaliDigits(mobilePendingCount)}টি পেন্ডিং`
                              : `${mobilePendingCount} Nos Pending`}
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="py-2 px-1 text-center border-r border-emerald-200/80 align-middle">
                      <div className="flex flex-col items-center justify-center leading-tight text-slate-800 font-semibold text-[12px]">
                        <span className="whitespace-nowrap">{mobileDate.top}</span>
                        {mobileDate.bottom && (
                          <span className="whitespace-nowrap mt-0.5">{mobileDate.bottom}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-1 text-center align-middle">
                      <Link
                        href={`/egp-notice/${notice.id}`}
                        className={`inline-flex items-center justify-center bg-primary hover:bg-text-1 !text-white px-2.5 py-1.5 rounded-md font-bold text-[12px] shadow-xs active:scale-95 transition-all whitespace-nowrap ${isBn ? "font-bangla" : ""}`}
                      >
                        {isBn ? "দেখুন" : "View"}
                      </Link>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className={`p-8 text-center text-text-2 font-medium italic text-[14px] ${isBn ? "font-bangla not-italic" : ""}`}>
                  {isBn ? "এই ক্যাটাগরিতে কোনো নোটিশ পাওয়া যায়নি।" : "No notices found in this category."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default NoticeTable;
