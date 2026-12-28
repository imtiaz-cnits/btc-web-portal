"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { isStaffRole } from "@/lib/rbacConfig";
import { deleteNotice, saveNoticeWinners, saveFileNoticeWinners } from "@/app/actions/notices";
import {
  parseNoticeTableData,
  serializeNoticeTableData,
  tableSpecToRowsArray,
  normalizeNoticeTableData,
} from "@/lib/tableEngine/normalizer";
import {
  sortRowsByTenderIdAsc,
  sortPairedRowsByTenderIdAsc,
  sortWinnerPairedRowsFirst,
  isSelectedWinnerValue,
  PENDING_WINNER_LABEL,
} from "@/lib/tableEngine/sortRows";
import { isNoticeExpired, normalizeFiscalYear } from "@/lib/date";
import { resolveDynamicPayOrderTo } from "@/lib/payOrder";
import {
  stripNoticeDepartmentTag,
  extractNoticeDepartmentMeta,
  getNoticeLotteryPendingCount,
} from "@/lib/noticeDisplay";
import {
  DEFAULT_LIGHT_LTM_HEADER_BG,
  WINNER_ROW_BG_PRESETS,
  formatWinnerNameTwoWordsPerLine,
  softenTableColor,
  stripPointZeroZero,
  stripAmountDecimals,
} from "@/lib/tableColors";
import { resolveNoticeFileUrl, resolveNoticeMethodTag } from "@/lib/fileUrl";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";
import DeleteButton from "@/components/dashboard/DeleteButton";
import WhatsAppShareButton from "@/components/dashboard/WhatsAppShareButton";
import EmailShareButton from "@/components/dashboard/EmailShareButton";
import {
  Calendar,
  FileSpreadsheet,
  FileText,
  FileDown,
  Edit3,
  Eye,
  EyeOff,
  X,
  ExternalLink,
  CheckCircle2,
  Trophy,
  Plus,
  Trash2,
  Save,
  Upload,
  Building2,
  Landmark,
  Waves,
  Sprout,
  Route,
  HardHat,
  GraduationCap,
  HeartPulse,
  Droplets,
  Wheat,
  Zap,
  MapPin,
} from "lucide-react";

interface Notice {
  id: string;
  title: string;
  category: string;
  year?: string | null;
  status: string;
  publishDate?: Date | string | null;
  lastDate?: Date | string | null;
  lotteryDate?: Date | string | null;
  type: string;
  content?: string | null;
  filePath?: string | null;
  tableData?: string | null;
}

interface NoticesTableProps {
  notices: Notice[];
  startIndex: number;
  now: string;
  activeFilter?: string;
}

// -----------------------------------------------
// Inline Table Data Renderer
// -----------------------------------------------
const isCurrencyColumn = (hdr: string) => {
  if (!hdr) return false;
  const lower = hdr.toLowerCase();
  return lower.includes("cost") ||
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
    lower.includes("টাকা");
};

const formatCellValue = (val: string, hdr: string) => {
  if (!val) return "";
  const str = String(val).trim();
  const lowerHdr = (hdr || "").toLowerCase();

  const isFullNumberAmountCol =
    lowerHdr.includes("estimate") ||
    lowerHdr.includes("app cost") ||
    lowerHdr.includes("appcost") ||
    lowerHdr.includes("app estimate") ||
    lowerHdr.includes("tender security") ||
    lowerHdr.includes("security");

  if (isFullNumberAmountCol) {
    const cleanVal = str.replace(/,/g, "").trim();
    const num = parseFloat(cleanVal);
    if (!isNaN(num) && /^\d+(\.\d+)?$/.test(cleanVal)) {
      return Math.trunc(num).toLocaleString("en-IN");
    }
    return stripAmountDecimals(str);
  }

  if (isCurrencyColumn(hdr)) {
    const cleanVal = str.replace(/,/g, "").trim();
    const num = parseFloat(cleanVal);
    if (!isNaN(num) && /^\d+(\.\d+)?$/.test(cleanVal)) {
      if (num >= 10000000) { // 1 Crore
        const crVal = num / 10000000;
        return `${parseFloat(crVal.toFixed(2))} Cr`;
      } else if (num >= 100000) { // 1 Lakh
        const lacVal = num / 100000;
        return `${parseFloat(lacVal.toFixed(2))} Lac`;
      }

      return Math.trunc(num).toLocaleString("en-IN");
    }
    return stripAmountDecimals(str);
  }
  return stripPointZeroZero(str);
};

const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBengaliDigits = (numStr: string | number) =>
  numStr.toString().replace(/\d/g, (d) => bengaliDigits[parseInt(d)]);

const PDF_WINNER_HEADERS = [
  "Tender ID",
  "Brief Description of Works",
  "Work Location",
  "Type of Method",
  "Estimate Cost Tk.",
  "Bank Credit",
  "(BD) Tender Security",
  "Document Price. Tk",
  "Schedule & BD Last Selling Date",
  "WINNER LIST NAME",
];

const isBankCreditColumn = (hdr: string) => {
  const lower = (hdr || "").toLowerCase();
  return lower.includes("bank credit") || lower.includes("credit line");
};

const formatNoticeHeaderLabel = (
  hdr: string,
  noticeCategory?: string,
  tableType?: string
) => {
  const lower = (hdr || "").toLowerCase().trim();
  if (lower.replace(/\s+/g, "") === "tenderid" || lower === "tender id") {
    return "Tender ID";
  }
  if (lower.includes("bank credit") || lower.includes("credit line")) {
    return "Bank Credit";
  }
  if (lower.includes("app estimate") || lower.includes("estimate cost")) {
    const isOtm =
      (noticeCategory || "").toUpperCase() === "OTM" ||
      (tableType || "").toUpperCase().includes("OTM");
    return isOtm ? "APP Estimate Cost Tk." : "Estimate Cost Tk.";
  }
  if (lower === "method" || lower.includes("type of method") || lower.includes("type of mathod") || lower.includes("typeofmethod")) {
    return "Met-hod";
  }
  if (lower.includes("document price") || (lower.includes("document") && lower.includes("price")) || lower.includes("schedule price") || lower.includes("doc fees") || lower.includes("doc price")) {
    return "Schedule Price. Tk";
  }
  if (lower.includes("tender security") || lower.includes("security")) {
    return "(BD) Tender Security";
  }
  if (lower.includes("winner")) {
    return "Winner List Name";
  }
  return hdr;
};

interface FileWinnerTableState {
  officeName: string;
  subTitle: string;
  payOrderTo: string;
  bottomWarning: string;
  headerBgColor: string;
  headers: string[];
  rows: string[][];
  columnColors: string[];
  winnerRowColors: string[];
}

const getTodayDhakaInputDate = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(new Date())
    .replace(/\//g, "-");

const formatDateToDhakaInput = (dateVal?: Date | string | null) => {
  if (!dateVal) return "";
  try {
    const d = new Date(dateVal);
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
};

const getDraftWinnerCount = (tableData?: string | null, category?: string): number => {
  if (!tableData || category === "LOTTERY_RESULT") return 0;
  try {
    const v3Data = parseNoticeTableData(tableData);
    if (v3Data.tables && v3Data.tables.length > 0) {
      return v3Data.tables.reduce((acc: number, t: any) => {
        const { headers, rows } = tableSpecToRowsArray(t);
        const winnerColIdx = (headers || []).findIndex((h: string) =>
          h.toUpperCase().replace(/\./g, "").includes("WINNER")
        );
        if (winnerColIdx === -1) return acc;
        const count = (rows || []).filter(
          (r: any) => r[winnerColIdx] && String(r[winnerColIdx]).trim() !== ""
        ).length;
        return acc + count;
      }, 0);
    }
  } catch {
    // ignore
  }
  return 0;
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

const getHeaderTextColor = (bgColor: string) => {
  if (!bgColor) return "text-slate-800";
  const softened = softenTableColor(bgColor);
  const m = softened.match(/^#([0-9a-f]{6})$/i);
  if (m) {
    const r = parseInt(m[1].slice(0, 2), 16);
    const g = parseInt(m[1].slice(2, 4), 16);
    const b = parseInt(m[1].slice(4, 6), 16);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= 165 ? "text-slate-800" : "text-white";
  }
  return "text-slate-800";
};

function TableDataPreview({ tableData, category }: { tableData: string; category?: string }) {
  try {
    const parsed = JSON.parse(tableData || "{}");
    const v3Data = parseNoticeTableData(tableData);

    if (v3Data.tables && v3Data.tables.length > 0) {
      const tables = v3Data.tables.map((table: any) => {
        const { headers, rows, columnColors } = tableSpecToRowsArray(table);
        return {
          type: table.tableType,
          officeName: table.title || "",
          subTitle: table.subtitle || "",
          headerBgColor: table.headerBgColor,
          columnColors,
          headers,
          rows,
          winnerRowColors: Array.isArray(table.extra?.winnerRowColors)
            ? table.extra.winnerRowColors
            : [],
        };
      });
      return (
        <div className="space-y-6 custom-table-preview">
          {tables.map((table: any, tIdx: number) => {
            const headerBg = softenTableColor(table.headerBgColor, DEFAULT_LIGHT_LTM_HEADER_BG);
            const rawHeaders = table.headers || [];
            const rawRows = table.rows || [];
            const isWinnerNotice =
              category === "LOTTERY_RESULT" ||
              table.type === "LOTTERY_RESULT";
            const rawWinnerColIdx = rawHeaders.findIndex((h: string) =>
              h.toUpperCase().replace(/\./g, "").includes("WINNER")
            );
            const hideDraftWinnerCol = !isWinnerNotice && rawWinnerColIdx !== -1;
            const excludedColIndices = new Set<number>();
            if (hideDraftWinnerCol && rawWinnerColIdx !== -1) {
              excludedColIndices.add(rawWinnerColIdx);
            }
            if (isWinnerNotice) {
              rawHeaders.forEach((h: string, idx: number) => {
                if (isBankCreditColumn(h)) excludedColIndices.add(idx);
              });
            }
            const headers =
              excludedColIndices.size > 0
                ? rawHeaders.filter((_: string, idx: number) => !excludedColIndices.has(idx))
                : rawHeaders;
            const rows =
              excludedColIndices.size > 0
                ? rawRows.map((r: string[]) =>
                    Array.isArray(r) ? r.filter((_: string, idx: number) => !excludedColIndices.has(idx)) : r
                  )
                : rawRows;
            const effectiveColumnColors =
              excludedColIndices.size > 0 && Array.isArray(table.columnColors)
                ? table.columnColors.filter((_: string, idx: number) => !excludedColIndices.has(idx))
                : table.columnColors;
            const hasSl = headers.some((h: string) => {
              const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
              return norm === "slno" || norm === "sl";
            });

            const securityColIdx = headers.findIndex((h: string) =>
              h.toLowerCase().includes("security"),
            );
            const docFeesColIdx = headers.findIndex((h: string) => {
              const lower = h.toLowerCase();
              return lower.includes("fee") || lower.includes("price");
            });
            const winnerColIdx = headers.findIndex((h: string) =>
              h.toUpperCase().replace(/\./g, "").includes("WINNER")
            );

            const parseMoney = (val: string) => {
              if (!val) return 0;
              const parsed = parseFloat(val.toString().replace(/,/g, ""));
              return isNaN(parsed) ? 0 : Math.trunc(parsed);
            };

            const formatMoney = (val: number) => {
              if (!val) return "0";
              return Math.trunc(val).toLocaleString("en-IN");
            };

            const pairedRows: Array<{ row: string[]; winnerBg: string }> = (rows || []).map(
              (row: string[], origIdx: number) => ({
                row,
                winnerBg: table.winnerRowColors?.[origIdx] || "",
              }),
            );
            const displayPairedRows = isWinnerNotice
              ? sortWinnerPairedRowsFirst(pairedRows, headers, winnerColIdx)
              : sortPairedRowsByTenderIdAsc(pairedRows, headers);
            const displayRows = displayPairedRows.map((item: { row: string[]; winnerBg: string }) => item.row);

            const totalSecurity =
              securityColIdx !== -1
                ? displayRows.reduce(
                  (sum: number, r: string[]) =>
                    sum + parseMoney(r[securityColIdx]),
                  0,
                )
                : 0;
            const totalDocFees =
              docFeesColIdx !== -1
                ? displayRows.reduce(
                  (sum: number, r: string[]) =>
                    sum + parseMoney(r[docFeesColIdx]),
                  0,
                )
                : 0;

            return (
              <div key={tIdx} className="space-y-2">
                {table.officeName && (
                  <p className="text-xs font-bold text-slate-700 text-center">
                    {stripNoticeDepartmentTag(table.officeName)}
                  </p>
                )}
                {table.subTitle && (
                  <p className="text-[10px] font-semibold text-slate-500 text-center -mt-1.5">
                    {table.subTitle}
                  </p>
                )}
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr
                        style={{ backgroundColor: headerBg }}
                        className={getHeaderTextColor(headerBg)}
                      >
                        {!hasSl && (
                          <th
                            style={{ backgroundColor: headerBg }}
                            className={`px-3 py-2 text-left font-bold whitespace-nowrap border text-[10px] uppercase tracking-wide border-slate-200 ${getHeaderTextColor(headerBg) === "text-white" ? "!text-white" : "!text-slate-800"
                              }`}
                          >
                            SL No
                          </th>
                        )}
                        {headers.map((h: string, i: number) => (
                          <th
                            key={i}
                            style={{ backgroundColor: headerBg }}
                            className={`px-3 py-2 text-left font-bold whitespace-normal border text-[10px] tracking-wide border-slate-200 ${(h || "").toLowerCase().includes("winner") ? "text-center" : "uppercase"} ${getHeaderTextColor(headerBg) === "text-white" ? "!text-white" : "!text-slate-800"
                              }`}
                          >
                            {formatNoticeHeaderLabel(h, category, table.type)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {displayPairedRows.map(({ row, winnerBg }: { row: string[]; winnerBg: string }, rIdx: number) => {
                        const isWinnerRow = winnerColIdx !== -1 && row[winnerColIdx] && row[winnerColIdx].trim() !== "";
                        const resolvedWinnerCellBg =
                          winnerBg && winnerBg.toLowerCase() !== "#ffffff"
                            ? softenTableColor(winnerBg, "#ffffff", 224)
                            : "#ffffff";
                        return (
                          <tr
                            key={rIdx}
                            className={
                              isWinnerNotice || isWinnerRow
                                ? "bg-white font-bold"
                                : rIdx % 2 === 0
                                  ? "bg-white"
                                  : "bg-slate-50"
                            }
                          >
                            {!hasSl && (
                              <td
                                style={
                                  isWinnerNotice || isWinnerRow
                                    ? { backgroundColor: "#ffffff" }
                                    : effectiveColumnColors?.[0]
                                      ? { backgroundColor: softenTableColor(effectiveColumnColors[0], "#ffffff", 232) }
                                      : undefined
                                }
                                className="px-3 py-2 border border-slate-200 !text-slate-800 text-left whitespace-normal font-bold"
                              >
                                {rIdx + 1}
                              </td>
                            )}
                            {row.map((cell: string, cIdx: number) => {
                              const isDesc = (headers[cIdx] || "").toLowerCase().includes("description");
                              const isCurrency = isCurrencyColumn(headers[cIdx] || "");
                              const isWinnerCell = cIdx === winnerColIdx;
                              const cellBg = isWinnerCell
                                ? resolvedWinnerCellBg
                                : isWinnerNotice || isWinnerRow
                                  ? "#ffffff"
                                  : effectiveColumnColors?.[cIdx]
                                    ? softenTableColor(effectiveColumnColors[cIdx], "#ffffff", 232)
                                    : undefined;
                              return (
                                <td
                                  key={cIdx}
                                  style={cellBg ? { backgroundColor: cellBg } : undefined}
                                  className={`px-3 py-2 border border-slate-200 !text-slate-800 ${isWinnerCell ? "whitespace-pre-line text-center" : isDesc ? "whitespace-normal min-w-[220px]" : "whitespace-normal"
                                    } ${isWinnerCell ? "text-center" : isCurrency ? "text-right" : "text-left"}`}
                                >
                                  {isWinnerCell
                                    ? formatWinnerNameTwoWordsPerLine(
                                        isSelectedWinnerValue(cell)
                                          ? cell
                                          : isWinnerNotice
                                            ? PENDING_WINNER_LABEL
                                            : cell,
                                      )
                                    : formatCellValue(cell, headers[cIdx] || "")}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}

                      {/* Sum Totals Row if any sum matches */}
                      {(securityColIdx !== -1 || docFeesColIdx !== -1) && (
                        <tr className="bg-[#ffffcc] font-bold text-slate-800 border-t border-slate-200">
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
                                  className="px-3 py-2 text-right font-extrabold bg-[#ffffcc] border border-slate-200 !text-slate-800"
                                  colSpan={colSpanCount + (!hasSl ? 1 : 0)}
                                >
                                  Total Amount BD Tk =
                                </td>
                              );
                            }
                            // Skip columns merged by colSpan
                            const minTotalColIdx = Math.min(
                              securityColIdx !== -1
                                ? securityColIdx
                                : docFeesColIdx,
                              headers.length,
                            );
                            if (idx < minTotalColIdx) {
                              return null;
                            }
                            if (idx === securityColIdx) {
                              return (
                                <td
                                  key={idx}
                                  className="px-3 py-2 font-extrabold !text-slate-800 bg-[#ffffcc] border border-slate-200 text-right whitespace-normal"
                                >
                                  {formatMoney(totalSecurity)}
                                </td>
                              );
                            }
                            if (idx === docFeesColIdx) {
                              return (
                                <td
                                  key={idx}
                                  className="px-3 py-2 font-extrabold !text-slate-800 bg-[#ffffcc] border border-slate-200 text-right whitespace-normal"
                                >
                                  {formatMoney(totalDocFees)}
                                </td>
                              );
                            }
                            return (
                              <td
                                key={idx}
                                className="px-3 py-2 border border-slate-200 bg-[#ffffcc] !text-slate-800"
                              ></td>
                            );
                          })}
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // PWD template
    if (parsed.isPwdTemplate) {
      const headerBg = parsed.headerBgColor;
      const headers = parsed.headers || [];
      const rows = parsed.rows || [];
      const winnerColIdx = headers.findIndex((h: string) =>
        h.toUpperCase().replace(/\./g, "").includes("WINNER")
      );
      const hasSl = headers.some((h: string) => {
        const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
        return norm === "slno" || norm === "sl";
      });
      return (
        <div className="space-y-2 custom-table-preview">
          {parsed.officeName && (
            <p className="text-xs font-bold text-slate-600 text-center">{parsed.officeName}</p>
          )}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr
                  style={headerBg ? { backgroundColor: headerBg } : { backgroundColor: "#1b4332" }}
                  className={getHeaderTextColor(headerBg || "#1b4332")}
                >
                  {!hasSl && (
                    <th
                      style={headerBg ? { backgroundColor: headerBg } : { backgroundColor: "#1b4332" }}
                      className={`px-3 py-2 text-left font-bold whitespace-normal border text-[10px] uppercase tracking-wide border-slate-200 ${getHeaderTextColor(headerBg || "#1b4332") === "text-white" ? "!text-white" : "!text-slate-800"
                        }`}
                    >
                      SL No
                    </th>
                  )}
                  {headers.map((h: string, i: number) => (
                    <th
                      key={i}
                      style={headerBg ? { backgroundColor: headerBg } : { backgroundColor: "#1b4332" }}
                      className={`px-3 py-2 text-left font-bold whitespace-normal border text-[10px] uppercase tracking-wide border-slate-200 ${getHeaderTextColor(headerBg || "#1b4332") === "text-white" ? "!text-white" : "!text-slate-800"
                        }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(rows || []).map((row: string[], rIdx: number) => {
                  const isWinnerRow = winnerColIdx !== -1 && row[winnerColIdx] && row[winnerColIdx].trim() !== "";
                  return (
                    <tr
                      key={rIdx}
                      className={
                        isWinnerRow
                          ? "bg-white font-bold"
                          : rIdx % 2 === 0
                            ? "bg-white"
                            : "bg-slate-50"
                      }
                    >
                      {!hasSl && (
                        <td
                          style={isWinnerRow ? { backgroundColor: "#ffffff" } : parsed.columnColors?.[0] ? { backgroundColor: parsed.columnColors[0] } : undefined}
                          className="px-3 py-2 border border-slate-200 !text-slate-800 text-left whitespace-normal font-bold"
                        >
                          {rIdx + 1}
                        </td>
                      )}
                      {row.map((cell: string, cIdx: number) => {
                        const cellBg = isWinnerRow ? "#ffffff" : parsed.columnColors?.[cIdx];
                        const isDesc = (headers?.[cIdx] || "").toLowerCase().includes("description");
                        const isWinnerCell = cIdx === winnerColIdx;
                        return (
                          <td
                            key={cIdx}
                            style={cellBg ? { backgroundColor: cellBg } : undefined}
                            className={`px-3 py-2 border border-slate-200 !text-slate-800 ${isWinnerCell ? "whitespace-pre-line" : isDesc ? "whitespace-normal min-w-[220px]" : "whitespace-normal"
                              }`}
                          >
                            {isWinnerCell ? formatWinnerNameTwoWordsPerLine(cell) : formatCellValue(cell, headers?.[cIdx] || "")}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // Legacy simple format
    if (parsed.headers && parsed.rows) {
      const headerBg = parsed.headerBgColor;
      const headers = parsed.headers || [];
      const rows = parsed.rows || [];
      const winnerColIdx = headers.findIndex((h: string) =>
        h.toUpperCase().replace(/\./g, "").includes("WINNER")
      );
      const hasSl = headers.some((h: string) => {
        const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
        return norm === "slno" || norm === "sl";
      });
      return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 custom-table-preview">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr
                style={headerBg ? { backgroundColor: headerBg } : { backgroundColor: "#1b4332" }}
                className={getHeaderTextColor(headerBg || "#1b4332")}
              >
                {!hasSl && (
                  <th
                    style={headerBg ? { backgroundColor: headerBg } : { backgroundColor: "#1b4332" }}
                    className={`px-3 py-2 text-left font-bold whitespace-normal border text-[10px] uppercase tracking-wide border-slate-200 ${getHeaderTextColor(headerBg || "#1b4332") === "text-white" ? "!text-white" : "!text-slate-800"
                      }`}
                  >
                    SL No
                  </th>
                )}
                {headers.map((h: string, i: number) => (
                  <th
                    key={i}
                    style={headerBg ? { backgroundColor: headerBg } : { backgroundColor: "#1b4332" }}
                    className={`px-3 py-2 text-left font-bold whitespace-normal border text-[10px] uppercase tracking-wide border-slate-200 ${getHeaderTextColor(headerBg || "#1b4332") === "text-white" ? "!text-white" : "!text-slate-800"
                      }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(rows || []).map((row: string[], rIdx: number) => {
                const isWinnerRow = winnerColIdx !== -1 && row[winnerColIdx] && row[winnerColIdx].trim() !== "";
                return (
                  <tr
                    key={rIdx}
                    className={
                      isWinnerRow
                        ? "bg-white font-bold"
                        : rIdx % 2 === 0
                          ? "bg-white"
                          : "bg-slate-50"
                    }
                  >
                    {!hasSl && (
                      <td
                        style={isWinnerRow ? { backgroundColor: "#ffffff" } : parsed.columnColors?.[0] ? { backgroundColor: parsed.columnColors[0] } : undefined}
                        className="px-3 py-2 border border-slate-200 !text-slate-800 text-left whitespace-normal font-bold"
                      >
                        {rIdx + 1}
                      </td>
                    )}
                    {row.map((cell: string, cIdx: number) => {
                      const cellBg = isWinnerRow ? "#ffffff" : parsed.columnColors?.[cIdx];
                      const isDesc = (headers?.[cIdx] || "").toLowerCase().includes("description");
                      const isWinnerCell = cIdx === winnerColIdx;
                      return (
                        <td
                          key={cIdx}
                          style={cellBg ? { backgroundColor: cellBg } : undefined}
                          className={`px-3 py-2 border border-slate-200 !text-slate-800 ${isWinnerCell ? "whitespace-pre-line" : isDesc ? "whitespace-normal min-w-[220px]" : "whitespace-normal"
                            }`}
                        >
                          {isWinnerCell ? formatWinnerNameTwoWordsPerLine(cell) : formatCellValue(cell, headers?.[cIdx] || "")}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }
  } catch (e) {
    // fall through
  }

  return (
    <div className="text-center py-6 text-slate-400 text-xs font-semibold">
      Table data could not be parsed.
    </div>
  );
}

const getDepartmentVisual = (code: string) => {
  const upper = (code || "").toUpperCase();
  if (upper.includes("BWDB") || upper.includes("WASA")) {
    return {
      Icon: Waves,
      pillCls: "bg-sky-50 text-sky-800 border-sky-200/90",
      iconBoxCls: "bg-sky-600 text-white",
    };
  }
  if (upper.includes("BADC")) {
    return {
      Icon: Sprout,
      pillCls: "bg-lime-50 text-lime-800 border-lime-200/90",
      iconBoxCls: "bg-lime-600 text-white",
    };
  }
  if (upper.includes("RHD")) {
    return {
      Icon: Route,
      pillCls: "bg-amber-50 text-amber-800 border-amber-200/90",
      iconBoxCls: "bg-amber-600 text-white",
    };
  }
  if (upper.includes("LGED")) {
    return {
      Icon: Landmark,
      pillCls: "bg-emerald-50 text-emerald-800 border-emerald-200/90",
      iconBoxCls: "bg-emerald-600 text-white",
    };
  }
  if (upper.includes("PWD")) {
    return {
      Icon: HardHat,
      pillCls: "bg-indigo-50 text-indigo-800 border-indigo-200/90",
      iconBoxCls: "bg-indigo-600 text-white",
    };
  }
  if (upper.includes("EED")) {
    return {
      Icon: GraduationCap,
      pillCls: "bg-violet-50 text-violet-800 border-violet-200/90",
      iconBoxCls: "bg-violet-600 text-white",
    };
  }
  if (upper.includes("HED")) {
    return {
      Icon: HeartPulse,
      pillCls: "bg-rose-50 text-rose-800 border-rose-200/90",
      iconBoxCls: "bg-rose-600 text-white",
    };
  }
  if (upper.includes("DPHE")) {
    return {
      Icon: Droplets,
      pillCls: "bg-cyan-50 text-cyan-800 border-cyan-200/90",
      iconBoxCls: "bg-cyan-600 text-white",
    };
  }
  if (upper.includes("FOOD")) {
    return {
      Icon: Wheat,
      pillCls: "bg-orange-50 text-orange-800 border-orange-200/90",
      iconBoxCls: "bg-orange-600 text-white",
    };
  }
  if (
    upper.includes("BPDB") ||
    upper.includes("PDB") ||
    upper.includes("BREB") ||
    upper.includes("REB") ||
    upper.includes("NESCO") ||
    upper.includes("PGCB")
  ) {
    return {
      Icon: Zap,
      pillCls: "bg-yellow-50 text-yellow-800 border-yellow-200/90",
      iconBoxCls: "bg-yellow-500 text-white",
    };
  }
  if (
    upper.includes("POURASHAVA") ||
    upper === "ZP" ||
    upper === "UZP" ||
    code.includes("পৌরসভা") ||
    code.includes("পরিষদ")
  ) {
    return {
      Icon: Landmark,
      pillCls: "bg-teal-50 text-teal-800 border-teal-200/90",
      iconBoxCls: "bg-teal-600 text-white",
    };
  }
  return {
    Icon: Building2,
    pillCls: "bg-slate-50 text-slate-700 border-slate-200/90",
    iconBoxCls: "bg-slate-600 text-white",
  };
};

function DepartmentIconBadge({
  title,
  tableData,
}: {
  title: string;
  tableData?: string | null;
}) {
  const meta = extractNoticeDepartmentMeta(title, tableData, true);
  if (!meta.code && !meta.place) {
    return <span className="text-slate-300 text-xs font-semibold">—</span>;
  }

  if (!meta.code && meta.place) {
    return (
      <span
        title={meta.fullLabel}
        className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-lg border bg-teal-50 text-teal-800 border-teal-200/90 text-[11.5px] font-bold whitespace-nowrap shadow-2xs"
      >
        <span className="w-5 h-5 rounded-md bg-teal-600 text-white flex items-center justify-center shrink-0">
          <MapPin className="w-3 h-3" />
        </span>
        <span>{meta.place}</span>
      </span>
    );
  }

  const { Icon, pillCls, iconBoxCls } = getDepartmentVisual(meta.code);
  return (
    <span
      title={meta.fullLabel}
      className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-lg border text-[11.5px] font-extrabold tracking-wide whitespace-nowrap shadow-2xs ${pillCls}`}
    >
      <span
        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${iconBoxCls}`}
      >
        <Icon className="w-3 h-3" />
      </span>
      <span>{meta.code}</span>
    </span>
  );
}

// -----------------------------------------------
// Main Component
// -----------------------------------------------
export default function NoticesTable({ notices, startIndex, now, activeFilter }: NoticesTableProps) {
  const { data: session } = useSession();
  const sessionUser = session?.user as any;
  const isStaffUser = isStaffRole(
    sessionUser?.accessRole,
    Boolean(sessionUser?.isSuperAdmin)
  );
  const searchParams = useSearchParams();
  const filter = activeFilter || searchParams?.get("filter") || "live-ltm";
  const isWinnersTab = filter === "winners";
  const showDepartmentColumn = filter !== "rich-description";
  const showLotteryPendingColumn = isWinnersTab;
  const showYearColumn = !isWinnersTab;
  const showLastDateColumn =
    filter === "all" ||
    filter === "live-ltm" ||
    filter === "live-otm" ||
    filter === "rich-description" ||
    filter === "pending" ||
    filter === "winners" ||
    filter === "published";
  const showWinnerDateColumn = isWinnersTab;
  const nowDate = new Date(now);
  const [quickViewNotice, setQuickViewNotice] = useState<Notice | null>(null);

  const [isSelectingWinners, setIsSelectingWinners] = useState(false);
  const [tempTableData, setTempTableData] = useState<any>(null);
  const [tableWinnerLotteryDate, setTableWinnerLotteryDate] = useState("");
  const [submitWinnersLoading, setSubmitWinnersLoading] = useState(false);
  const [savingAction, setSavingAction] = useState<"draft" | "publish" | null>(null);

  // PDF / File Notice Winner Selection State (PDF File Upload + Full LTM/OTM Table)
  const [isSelectingFileWinners, setIsSelectingFileWinners] = useState(false);
  const [fileWinnerTab, setFileWinnerTab] = useState<"pdf" | "table">("pdf");
  const [winnerPdfFile, setWinnerPdfFile] = useState<File | null>(null);
  const [winnerPdfPreviewUrl, setWinnerPdfPreviewUrl] = useState<string>("");
  const [fileWinnerTable, setFileWinnerTable] = useState<FileWinnerTableState | null>(null);
  const [fileWinnerLotteryDate, setFileWinnerLotteryDate] = useState("");
  const [showPdfRefPreview, setShowPdfRefPreview] = useState(true);

  useEffect(() => {
    return () => {
      if (winnerPdfPreviewUrl) {
        URL.revokeObjectURL(winnerPdfPreviewUrl);
      }
    };
  }, [winnerPdfPreviewUrl]);

  const handleWinnerPdfFileSelect = (file: File | null) => {
    if (winnerPdfPreviewUrl) {
      URL.revokeObjectURL(winnerPdfPreviewUrl);
    }
    if (!file) {
      setWinnerPdfFile(null);
      setWinnerPdfPreviewUrl("");
      return;
    }
    const lowerName = (file.name || "").toLowerCase();
    const isPdfFile = lowerName.endsWith(".pdf") || file.type === "application/pdf";
    if (!isPdfFile) {
      alert("অনুগ্রহ করে শুধুমাত্র PDF ফাইল (.pdf) আপলোড করুন।");
      setWinnerPdfFile(null);
      setWinnerPdfPreviewUrl("");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("PDF ফাইলের সাইজ সর্বোচ্চ 10MB হতে হবে।");
      setWinnerPdfFile(null);
      setWinnerPdfPreviewUrl("");
      return;
    }
    setWinnerPdfFile(file);
    setWinnerPdfPreviewUrl(URL.createObjectURL(file));
  };

  // Project Flatpickr Calendar setup for Winner Modal Lottery Date
  const [flatpickrReady, setFlatpickrReady] = useState(false);
  const winnerLotteryDateRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!document.getElementById("flatpickr-css")) {
      const link = document.createElement("link");
      link.id = "flatpickr-css";
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css";
      document.head.appendChild(link);
    }

    const existingScript = document.getElementById("flatpickr-js") as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "flatpickr-js";
      script.src = "https://cdn.jsdelivr.net/npm/flatpickr";
      script.onload = () => setFlatpickrReady(true);
      document.head.appendChild(script);
    } else if ((window as any).flatpickr) {
      setFlatpickrReady(true);
    } else {
      const onLoaded = () => setFlatpickrReady(true);
      existingScript.addEventListener("load", onLoaded);
      return () => existingScript.removeEventListener("load", onLoaded);
    }
  }, []);

  useEffect(() => {
    const isModalOpen = isSelectingWinners || isSelectingFileWinners;
    const el = winnerLotteryDateRef.current as any;
    if (!isModalOpen || !el || !(window as any).flatpickr) return;

    if (el._flatpickr) {
      el._flatpickr.destroy();
    }

    const activeDate = isSelectingFileWinners
      ? fileWinnerLotteryDate
      : tableWinnerLotteryDate;

    const fp = (window as any).flatpickr(el, {
      dateFormat: "d-m-Y",
      allowInput: true,
      defaultDate: activeDate || getTodayDhakaInputDate(),
      onOpen: (_selectedDates: any, _dateStr: string, instance: any) => {
        if (instance?.calendarContainer) {
          instance.calendarContainer.style.zIndex = "100000";
        }
      },
      onChange: (_selectedDates: any, dateStr: string) => {
        if (isSelectingFileWinners) {
          setFileWinnerLotteryDate(dateStr);
        } else {
          setTableWinnerLotteryDate(dateStr);
        }
      },
    });

    return () => {
      if (fp && typeof fp.destroy === "function") {
        fp.destroy();
      }
    };
  }, [isSelectingWinners, isSelectingFileWinners, flatpickrReady]);

  const resetModalState = () => {
    setQuickViewNotice(null);
    setIsSelectingWinners(false);
    setTempTableData(null);
    setTableWinnerLotteryDate("");
    setSavingAction(null);
    setIsSelectingFileWinners(false);
    setFileWinnerTab("pdf");
    if (winnerPdfPreviewUrl) {
      URL.revokeObjectURL(winnerPdfPreviewUrl);
    }
    setWinnerPdfFile(null);
    setWinnerPdfPreviewUrl("");
    setFileWinnerTable(null);
    setFileWinnerLotteryDate("");
    setShowPdfRefPreview(true);
  };

  const formatDateOnlyDhaka = (dateVal?: Date | string | null) => {
    if (!dateVal) return "N/A";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "N/A";
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
      .format(d)
      .replace(/\//g, "-");
  };

  const formatLastDate = (notice: Notice) => {
    if (!notice.lastDate) return "N/A";
    const d = new Date(notice.lastDate);
    if (isNaN(d.getTime())) return "N/A";

    // Format date in Asia/Dhaka
    const dateStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(d).replace(/\//g, "-");

    // Check if it's the end of day (23:59:59.999 Dhaka time)
    // Dhaka is UTC+6, so 23:59:59.999 Dhaka is 17:59:59.999 UTC.
    const isDhakaEndOfDay = d.getUTCHours() === 17 && d.getUTCMinutes() === 59;
    const isDhakaMidnight = d.getUTCHours() === 18 && d.getUTCMinutes() === 0;

    const hasTime = !isDhakaEndOfDay && !isDhakaMidnight && (d.getUTCHours() !== 18 || d.getUTCMinutes() !== 0);

    if (hasTime) {
      const timeStr = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      }).format(d);
      return `${dateStr} ${timeStr}`;
    }
    return `${dateStr} 05:00 PM`;
  };

  const initWinnersMode = (notice: Notice) => {
    try {
      const v3Data = parseNoticeTableData(notice.tableData);
      let tables: any[] = [];
      if (v3Data.tables && v3Data.tables.length > 0) {
        tables = v3Data.tables.map((table: any) => {
          const { headers, rows, columnColors } = tableSpecToRowsArray(table);
          const savedWinnerColors: string[] = Array.isArray(table.extra?.winnerRowColors)
            ? table.extra.winnerRowColors
            : [];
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
            winnerRowColors: rows.map((_: any, ri: number) => savedWinnerColors[ri] || "#ffffff"),
          };
        });
      }

      // Ensure "WINNER LIST NAME" column exists in each table (keep original table type until Publish so drafts stay hidden publicly)
      const updatedTables = tables.map((table: any) => {
        const headers = [...(table.headers || [])];
        const rows = (table.rows || []).map((r: any) => Array.isArray(r) ? [...r] : []);
        const columnColors = [...(table.columnColors || [])];
        const winnerRowColors = rows.map(
          (_: any, ri: number) => table.winnerRowColors?.[ri] || "#ffffff"
        );

        const winnerColIdx = headers.findIndex((h: string) => h.toUpperCase().replace(/\./g, "").includes("WINNER"));
        if (winnerColIdx === -1) {
          headers.push("WINNER LIST NAME");
          columnColors.push("#ffffff");
          rows.forEach((r: any) => r.push(""));
        }
        return {
          ...table,
          type: notice.category === "LOTTERY_RESULT" ? "LOTTERY_RESULT" : (table.type && table.type !== "LOTTERY_RESULT" ? table.type : notice.category || "LTM"),
          headers,
          rows,
          columnColors,
          winnerRowColors,
        };
      });

      const initialLotteryDate =
        notice.category === "LOTTERY_RESULT" && notice.lotteryDate
          ? formatDateToDhakaInput(notice.lotteryDate) || getTodayDhakaInputDate()
          : getTodayDhakaInputDate();

      setTempTableData({
        version: "v2",
        tables: updatedTables
      });
      setTableWinnerLotteryDate(initialLotteryDate);
      setIsSelectingFileWinners(false);
      setIsSelectingWinners(true);
    } catch (err) {
      console.error("Failed to initialize winner selection mode", err);
    }
  };

  const createEmptyPdfWinnerRow = (notice: Notice): string[] => [
    "",
    "",
    "",
    notice.category === "OTM" ? "OTM" : "LTM",
    "",
    "",
    "",
    "",
    notice.lastDate ? formatLastDate(notice) : "",
    "",
  ];

  const initFileWinnersMode = (notice: Notice) => {
    setIsSelectingWinners(false);
    setTempTableData(null);
    setShowPdfRefPreview(true);

    const defaultMethod = notice.category === "OTM" ? "OTM" : "LTM";
    const defaultLastDate = notice.lastDate ? formatLastDate(notice) : "";
    const defaultSubTitle = `e-TENDER NOTICE. ${notice.title} (${defaultMethod} Method)`;
    const defaultColumnColors = ["", "", "", "", "", "", "", "", "", "#ffffff"];

    let savedPayOrderOptions: string[] = [];
    if (typeof window !== "undefined") {
      try {
        const rawOpts = localStorage.getItem("btc_notice_payorder_options");
        if (rawOpts) {
          const parsedOpts = JSON.parse(rawOpts);
          if (Array.isArray(parsedOpts)) savedPayOrderOptions = parsedOpts;
        }
      } catch {
        savedPayOrderOptions = [];
      }
    }
    const dynamicDefaultPayOrder = resolveDynamicPayOrderTo(
      "",
      [notice.title, defaultSubTitle],
      savedPayOrderOptions
    );

    let restoredTable: FileWinnerTableState | null = null;

    if (notice.tableData) {
      try {
        const v3Data = parseNoticeTableData(notice.tableData);
        if (v3Data.tables && v3Data.tables.length > 0) {
          const tbl = v3Data.tables[0];
          const { headers, rows } = tableSpecToRowsArray(tbl);
          const normHeaders = (headers || []).map((h) => (h || "").toLowerCase().replace(/\s+/g, " ").trim());
          const hasFullColumns = normHeaders.length >= PDF_WINNER_HEADERS.length;

          let mappedRows: string[][] = [];
          if (hasFullColumns) {
            mappedRows = (rows || []).map((r) =>
              PDF_WINNER_HEADERS.map((_, colIdx) => String(r[colIdx] ?? ""))
            );
          } else {
            const tenderIdx = normHeaders.findIndex((h) => h.replace(/\s/g, "").includes("tenderid"));
            const descIdx = normHeaders.findIndex((h) => h.includes("description") || h.includes("group"));
            const locIdx = normHeaders.findIndex((h) => h.includes("location"));
            const methodIdx = normHeaders.findIndex((h) => h.includes("method"));
            const costIdx = normHeaders.findIndex((h) => h.includes("estimate") || h.includes("cost"));
            const creditIdx = normHeaders.findIndex((h) => h.includes("credit") || h.includes("solvency"));
            const secIdx = normHeaders.findIndex((h) => h.includes("security"));
            const priceIdx = normHeaders.findIndex((h) => h.includes("price") || h.includes("fee"));
            const dateIdx = normHeaders.findIndex((h) => h.includes("selling") || h.includes("date"));
            const winnerIdx = normHeaders.findIndex((h) => h.toUpperCase().replace(/\./g, "").includes("WINNER"));

            mappedRows = (rows || []).map((r) => [
              tenderIdx !== -1 ? String(r[tenderIdx] ?? "") : String(r[0] ?? ""),
              descIdx !== -1 ? String(r[descIdx] ?? "") : String(r[1] ?? ""),
              locIdx !== -1 ? String(r[locIdx] ?? "") : "",
              methodIdx !== -1 ? String(r[methodIdx] ?? "") || defaultMethod : defaultMethod,
              costIdx !== -1 ? String(r[costIdx] ?? "") : "",
              creditIdx !== -1 ? String(r[creditIdx] ?? "") : "",
              secIdx !== -1 ? String(r[secIdx] ?? "") : "",
              priceIdx !== -1 ? String(r[priceIdx] ?? "") : "",
              dateIdx !== -1 ? String(r[dateIdx] ?? "") || defaultLastDate : defaultLastDate,
              winnerIdx !== -1 ? String(r[winnerIdx] ?? "") : String(r[r.length - 1] ?? ""),
            ]);
          }

          const savedWinnerColors: string[] = Array.isArray(tbl.extra?.winnerRowColors)
            ? tbl.extra.winnerRowColors
            : [];
          const restoredRows = mappedRows.length > 0 ? mappedRows : [createEmptyPdfWinnerRow(notice)];

          restoredTable = {
            officeName: tbl.title || notice.title,
            subTitle: tbl.subtitle || defaultSubTitle,
            payOrderTo: resolveDynamicPayOrderTo(
              tbl.payOrderTo || v3Data.sharedFooter?.payOrderTo || "",
              [tbl.title || notice.title, tbl.subtitle || defaultSubTitle],
              savedPayOrderOptions
            ),
            bottomWarning:
              tbl.bottomWarning ||
              v3Data.sharedFooter?.bottomWarning ||
              "ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট দিতে হবে।",
            headerBgColor: tbl.headerBgColor || DEFAULT_LIGHT_LTM_HEADER_BG,
            headers: [...PDF_WINNER_HEADERS],
            rows: restoredRows,
            columnColors: defaultColumnColors,
            winnerRowColors: restoredRows.map((_, ri) => savedWinnerColors[ri] || "#ffffff"),
          };
        }
      } catch {
        restoredTable = null;
      }
    }

    setFileWinnerTable(
      restoredTable || {
        officeName: notice.title,
        subTitle: defaultSubTitle,
        payOrderTo: dynamicDefaultPayOrder !== "N/A" ? dynamicDefaultPayOrder : "",
        bottomWarning: "ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট দিতে হবে।",
        headerBgColor: DEFAULT_LIGHT_LTM_HEADER_BG,
        headers: [...PDF_WINNER_HEADERS],
        rows: [createEmptyPdfWinnerRow(notice)],
        columnColors: defaultColumnColors,
        winnerRowColors: ["#ffffff"],
      }
    );

    if (winnerPdfPreviewUrl) {
      URL.revokeObjectURL(winnerPdfPreviewUrl);
    }
    setWinnerPdfFile(null);
    setWinnerPdfPreviewUrl("");
    setFileWinnerTab(restoredTable ? "table" : "pdf");

    const initialLotteryDate =
      notice.category === "LOTTERY_RESULT" && notice.lotteryDate
        ? formatDateToDhakaInput(notice.lotteryDate) || getTodayDhakaInputDate()
        : getTodayDhakaInputDate();
    setFileWinnerLotteryDate(initialLotteryDate);

    setIsSelectingFileWinners(true);
  };

  const handleSaveFileWinners = async (mode: "publish" | "draft") => {
    if (!quickViewNotice) return;

    // Mode A: Direct PDF Winner File Upload
    if (fileWinnerTab === "pdf") {
      const hasExistingPublishedPdf =
        quickViewNotice.category === "LOTTERY_RESULT" &&
        !quickViewNotice.tableData &&
        Boolean(quickViewNotice.filePath);

      if (!winnerPdfFile && !hasExistingPublishedPdf) {
        alert("পাবলিশ করার জন্য অনুগ্রহ করে একটি Winner PDF ফাইল আপলোড করুন।");
        return;
      }

      setSubmitWinnersLoading(true);
      setSavingAction("publish");
      try {
        const formData = new FormData();
        formData.append("id", quickViewNotice.id);
        formData.append("mode", "publish");
        formData.append("winnerMethod", "pdf");
        if (fileWinnerLotteryDate) {
          formData.append("lotteryDate", fileWinnerLotteryDate);
        }
        if (winnerPdfFile) {
          formData.append("winnerFile", winnerPdfFile);
        }

        const res = await saveFileNoticeWinners(formData);
        if (res.success) {
          alert(res.message);
          resetModalState();
          window.location.reload();
        } else {
          alert(res.message);
        }
      } catch (err: any) {
        console.error("Failed to save Winner PDF:", err);
        alert(`Failed to save Winner PDF: ${err?.message || err}`);
      } finally {
        setSubmitWinnersLoading(false);
        setSavingAction(null);
      }
      return;
    }

    // Mode B: Table Create Winner List Name (existing logic unchanged)
    if (!fileWinnerTable) return;

    const winnerColIdx = fileWinnerTable.headers.findIndex((h) =>
      h.toUpperCase().replace(/\./g, "").includes("WINNER")
    );

    const nonEmptyEntries = fileWinnerTable.rows
      .map((row, idx) => ({
        row,
        color: fileWinnerTable.winnerRowColors?.[idx] || "#ffffff",
      }))
      .filter(({ row }) =>
        row.some((cell, idx) => idx !== 3 && idx !== 8 && (cell || "").trim() !== "")
      );
    const nonEmptyRows = nonEmptyEntries.map((e) =>
      e.row.map((c, colIdx) =>
        isCurrencyColumn(fileWinnerTable.headers[colIdx] || "")
          ? stripAmountDecimals(c)
          : stripPointZeroZero(c)
      )
    );
    const nonEmptyWinnerRowColors = nonEmptyEntries.map((e) => e.color);

    if (mode === "publish") {
      const hasWinner = nonEmptyRows.some(
        (r) => winnerColIdx !== -1 && (r[winnerColIdx] || "").trim() !== ""
      );
      if (!hasWinner) {
        alert("পাবলিশ করার জন্য কমপক্ষে একটি সারিতে বিজয়ীর নাম (WINNER LIST NAME) লিখুন।");
        return;
      }
    } else if (nonEmptyRows.length === 0) {
      alert("ড্রাফট সেভ করার জন্য কমপক্ষে একটি সারির তথ্য লিখুন।");
      return;
    }

    setSubmitWinnersLoading(true);
    setSavingAction(mode);
    try {
      const v2Payload = {
        version: "v2",
        tables: [
          {
            id: `pdf-winner-${quickViewNotice.id}`,
            type: mode === "publish" ? "LOTTERY_RESULT" : (quickViewNotice.category || "LTM"),
            officeName: fileWinnerTable.officeName || quickViewNotice.title,
            subTitle: fileWinnerTable.subTitle,
            noticeDateBlock: quickViewNotice.publishDate ? formatPublishDate(quickViewNotice) : "",
            lastDateBlock: quickViewNotice.lastDate ? formatLastDate(quickViewNotice) : "",
            lotteryDateBlock: mode === "publish" ? (fileWinnerLotteryDate || "") : "",
            payOrderTo: fileWinnerTable.payOrderTo,
            bottomWarning: fileWinnerTable.bottomWarning,
            headerBgColor: fileWinnerTable.headerBgColor || DEFAULT_LIGHT_LTM_HEADER_BG,
            headers: fileWinnerTable.headers,
            columnColors: fileWinnerTable.columnColors,
            winnerRowColors: nonEmptyWinnerRowColors,
            rows: nonEmptyRows,
          },
        ],
      };

      const v3Payload = normalizeNoticeTableData(v2Payload);
      const serialized = serializeNoticeTableData(v3Payload);

      const formData = new FormData();
      formData.append("id", quickViewNotice.id);
      formData.append("mode", mode);
      formData.append("winnerMethod", "table");
      if (fileWinnerLotteryDate) {
        formData.append("lotteryDate", fileWinnerLotteryDate);
      }
      formData.append("tableData", serialized);

      const res = await saveFileNoticeWinners(formData);
      if (res.success) {
        alert(res.message);
        resetModalState();
        window.location.reload();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      console.error("Failed to save PDF winners:", err);
      alert(`Failed to save PDF winners: ${err?.message || err}`);
    } finally {
      setSubmitWinnersLoading(false);
      setSavingAction(null);
    }
  };

  const handleSaveWinners = async (mode: "publish" | "draft") => {
    if (!quickViewNotice || !tempTableData) return;

    if (mode === "publish") {
      const hasAnyWinner = (tempTableData.tables || []).some((t: any) => {
        const wIdx = (t.headers || []).findIndex((h: string) =>
          h.toUpperCase().replace(/\./g, "").includes("WINNER")
        );
        if (wIdx === -1) return false;
        return (t.rows || []).some((r: string[]) => isSelectedWinnerValue(r[wIdx]));
      });
      if (!hasAnyWinner) {
        alert("পাবলিশ করার জন্য কমপক্ষে একজন বিজয়ীর নাম লিখুন অথবা Draft হিসেবে সেভ করুন।");
        return;
      }
    }

    setSubmitWinnersLoading(true);
    setSavingAction(mode);
    try {
      let pdfBase64 = "";

      if (mode === "publish") {
        // Ensure the hidden render div exists
        const element = document.getElementById("pdf-render-capture");
        if (element) {
          const canvas = await html2canvas(element, {
            scale: 2, // higher resolution
            useCORS: true,
            backgroundColor: "#ffffff",
          });
          const imgData = canvas.toDataURL("image/jpeg", 0.95);

          const pdf = new jsPDF("p", "mm", "a4");
          const imgWidth = 210; // A4 size width in mm
          const pageHeight = 295; // A4 size height in mm
          const imgHeight = (canvas.height * imgWidth) / canvas.width;
          let heightLeft = imgHeight;
          let position = 0;

          pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;

          while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
          }

          const pdfDataUri = pdf.output("datauristring");
          pdfBase64 = pdfDataUri.split(",")[1];
        }
      }

      const payloadToNormalize = {
        ...tempTableData,
        tables: (tempTableData.tables || []).map((t: any) => ({
          ...t,
          type:
            mode === "publish"
              ? "LOTTERY_RESULT"
              : (t.type && t.type !== "LOTTERY_RESULT" ? t.type : quickViewNotice.category || "LTM"),
          lotteryDateBlock: mode === "publish" ? (tableWinnerLotteryDate || t.lotteryDateBlock || "") : (t.lotteryDateBlock || ""),
        })),
      };

      const v3Payload = normalizeNoticeTableData(payloadToNormalize);
      const res = await saveNoticeWinners(
        quickViewNotice.id,
        serializeNoticeTableData(v3Payload),
        pdfBase64,
        {
          mode,
          lotteryDate: tableWinnerLotteryDate,
        }
      );
      if (res.success) {
        alert(res.message);
        resetModalState();
        window.location.reload();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      console.error("Failed to save winners:", err);
      alert(`Failed to save winners: ${err?.message || err}`);
    } finally {
      setSubmitWinnersLoading(false);
      setSavingAction(null);
    }
  };

  const formatPublishDate = (notice: Notice) => {
    if (!notice.publishDate) return "N/A";
    const d = new Date(notice.publishDate);
    if (isNaN(d.getTime())) return "N/A";

    // Format date in Asia/Dhaka
    const dateStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(d).replace(/\//g, "-");

    const isScheduled = notice.status === "active" && d > nowDate;
    const isDhakaMidnight = d.getUTCHours() === 18 && d.getUTCMinutes() === 0;
    const hasTime = !isDhakaMidnight && (d.getUTCHours() !== 18 || d.getUTCMinutes() !== 0);

    if (isScheduled || hasTime) {
      const timeStr = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      }).format(d);
      return `${dateStr} ${timeStr}`;
    }
    return dateStr;
  };

  const formatWinnerDate = (notice: Notice) => {
    if (notice.lotteryDate) {
      const d = new Date(notice.lotteryDate);
      if (!isNaN(d.getTime())) {
        return new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Dhaka",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
          .format(d)
          .replace(/\//g, "-");
      }
    }

    if (notice.tableData) {
      try {
        const v3 = parseNoticeTableData(notice.tableData);
        const blockDate = (v3.tables?.[0]?.lotteryDateBlock || "").trim();
        if (blockDate) {
          const datePart = blockDate.split(/\s+/)[0].replace(/\//g, "-");
          if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
            const [y, m, day] = datePart.split("-");
            return `${day}-${m}-${y}`;
          }
          return datePart;
        }
      } catch {
        // ignore parse fallback
      }
    }

    return "N/A";
  };

  const getStatusBadge = (notice: Notice) => {
    if (notice.status !== "active") {
      return { label: "Draft", cls: "bg-amber-50 text-amber-600 border border-amber-100" };
    }

    const isScheduled = notice.publishDate && new Date(notice.publishDate) > nowDate;
    if (isScheduled) {
      return { label: "Scheduled", cls: "bg-blue-50 text-blue-600 border border-blue-100" };
    }

    const isWinner = notice.category === "LOTTERY_RESULT";
    if (isWinner) {
      return { label: "Winner Publish", cls: "bg-[#fffbeb] text-[#b45309] border border-[#fde68a]" };
    }

    const isExpired = Boolean(notice.lastDate && isNoticeExpired(notice.lastDate, nowDate));
    if (isExpired && (notice.category === "OTM" || notice.type === "TEXT")) {
      return { label: "Expired", cls: "bg-rose-50 text-rose-600 border border-rose-100" };
    }
    if (isExpired) {
      return { label: "Pending", cls: "bg-purple-50 text-purple-600 border border-purple-100" };
    }

    return { label: "Active", cls: "bg-emerald-50 text-emerald-600 border border-emerald-100" };
  };

  // Render preview content inside the Quick View modal
  const renderPreviewContent = (notice: Notice) => {
    const renderFileNode = () => {
      if (!notice.filePath) return null;
      const resolvedUrl = resolveNoticeFileUrl(notice.filePath);
      const ext = notice.filePath.split("?")[0].split(".").pop()?.toLowerCase();
      if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext || "")) {
        return (
          <img
            src={resolvedUrl}
            alt={notice.title}
            className="max-w-full max-h-[55vh] object-contain mx-auto rounded-xl shadow-sm"
          />
        );
      }
      return (
        <iframe
          src={`${resolvedUrl}#toolbar=0`}
          className="w-full h-[55vh] border-0 rounded-xl bg-slate-50"
          title="Notice Preview"
        />
      );
    };

    // Unpublished PDF notice (even if draft winner rows exist): show original PDF in Quick View
    if (notice.type === "FILE" && notice.category !== "LOTTERY_RESULT" && notice.filePath) {
      return renderFileNode();
    }

    // Legacy FILE notice with Winner Table attached: render Winner Table (or PDF fallback)
    if (notice.type === "FILE" && notice.category === "LOTTERY_RESULT" && notice.tableData) {
      return <TableDataPreview tableData={notice.tableData} category={notice.category} />;
    }

    // Table — render inline first (avoids PDF iframe cut-off/dark-theme issues)
    if (notice.tableData) {
      return <TableDataPreview tableData={notice.tableData} category={notice.category} />;
    }

    // File (image or PDF)
    if (notice.filePath) {
      return renderFileNode();
    }

    // Text (HTML)
    if (notice.content) {
      return (
        <div
          className="prose prose-sm max-w-none text-slate-700 leading-relaxed text-sm px-2"
          dangerouslySetInnerHTML={{ __html: notice.content }}
        />
      );
    }

    return (
      <div className="text-center py-10 text-slate-400 text-sm font-semibold">
        No preview content available.
      </div>
    );
  };

  return (
    <>
      <table className="w-full text-left border-collapse text-sm">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs w-12 text-center">SL</th>
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Title &amp; Type</th>
            {showLotteryPendingColumn && (
              <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Lottery Pending</th>
            )}
            {showDepartmentColumn && (
              <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Department</th>
            )}
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Category</th>
            {showYearColumn && (
              <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Year</th>
            )}
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Status</th>
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Publish Date</th>
            {showLastDateColumn && (
              <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Last Date</th>
            )}
            {showWinnerDateColumn && (
              <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Winner Date</th>
            )}
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-medium">
          {notices.map((notice, idx) => {
            const statusBadge = getStatusBadge(notice);
            return (
              <tr key={notice.id} className="hover:bg-slate-50/50 transition">
                {/* SL No */}
                <td className="px-3 py-4 text-center">
                  <span className="text-xs font-extrabold text-slate-400 bg-slate-100 w-7 h-7 rounded-lg flex items-center justify-center mx-auto">
                    {startIndex + idx + 1}
                  </span>
                </td>

                {/* Title & Type */}
                <td className="px-3 py-4">
                  <div className="space-y-1">
                    <span className="text-slate-800 font-bold line-clamp-1">{notice.title}</span>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold flex-wrap">
                      {notice.type === "FILE" && (
                        <span className="inline-flex items-center gap-1 text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">
                          <FileDown className="w-3 h-3" /> File
                        </span>
                      )}
                      {notice.type === "TEXT" && (
                        <span className="inline-flex items-center gap-1 text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">
                          <FileText className="w-3 h-3" /> Text
                        </span>
                      )}
                      {notice.type === "TABLE" && (
                        <span className="inline-flex items-center gap-1 text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">
                          <FileSpreadsheet className="w-3 h-3" /> Table
                        </span>
                      )}
                      {(() => {
                        const effectiveTableData =
                          notice.type === "FILE" && notice.category !== "LOTTERY_RESULT"
                            ? null
                            : notice.tableData;
                        const grpCount = getNoticeGroupCount(effectiveTableData, notice.category);
                        const draftWinners = getDraftWinnerCount(notice.tableData, notice.category);
                        return (
                          <>
                            {grpCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded text-[11px] font-bold">
                                {toBengaliDigits(grpCount)} গ্রুপ
                              </span>
                            )}
                            {draftWinners > 0 && (
                              <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold">
                                ড্রাফট বিজয়ী: {toBengaliDigits(draftWinners)}
                              </span>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </td>

                {/* Lottery Pending (Winners tab only — remaining unselected groups) */}
                {showLotteryPendingColumn && (() => {
                  const pendingCount = getNoticeLotteryPendingCount(notice.tableData);
                  return (
                    <td className="px-3 py-4 whitespace-nowrap">
                      {pendingCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/90 text-[11px] font-extrabold uppercase tracking-wide shadow-2xs">
                          {pendingCount} Nos Pending
                        </span>
                      ) : null}
                    </td>
                  );
                })()}

                {/* Department (Dynamic Icon Badge - hidden on Rich Description) */}
                {showDepartmentColumn && (
                  <td className="px-3 py-4 whitespace-nowrap">
                    {notice.type === "TEXT" ? (
                      <span className="text-slate-300 text-xs font-semibold">—</span>
                    ) : (
                      <DepartmentIconBadge
                        title={notice.title}
                        tableData={notice.tableData}
                      />
                    )}
                  </td>
                )}

                {/* Category (Winners tab displays LTM/OTM dynamically) */}
                <td className="px-3 py-4 whitespace-nowrap">
                  {isWinnersTab ? (() => {
                    const methodTag = resolveNoticeMethodTag({
                      category: notice.category,
                      title: notice.title,
                      tableData: notice.tableData,
                    });
                    return (
                      <span
                        className={`px-2.5 py-1 text-xs rounded-full font-bold uppercase tracking-wider ${
                          methodTag === "OTM"
                            ? "bg-teal-50 text-teal-700"
                            : "bg-green-50 text-green-700"
                        }`}
                      >
                        {methodTag}
                      </span>
                    );
                  })() : (
                    <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs rounded-full font-bold uppercase tracking-wider">
                      {notice.type === "TEXT" ? "LTM" : notice.category.replace("_", " ")}
                    </span>
                  )}
                </td>

                {/* Year (Dynamic Bangladesh Fiscal Year — hidden on Winners tab) */}
                {showYearColumn && (
                  <td className="px-3 py-4 text-slate-600 text-sm font-semibold whitespace-nowrap">
                    {normalizeFiscalYear(notice.year, notice.publishDate)}
                  </td>
                )}

                {/* Status */}
                <td className="px-3 py-4">
                  <span className={`px-2.5 py-1 text-xs rounded-full font-bold uppercase tracking-wider ${statusBadge.cls}`}>
                    {statusBadge.label}
                  </span>
                </td>

                {/* Publish Date (date only on Winners tab) */}
                <td className="px-3 py-4 text-xs font-semibold font-sans whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-900 border border-sky-300/90 font-bold shadow-2xs">
                    <Calendar className="w-3.5 h-3.5 shrink-0 text-sky-600" />
                    <span>
                      {isWinnersTab
                        ? formatDateOnlyDhaka(notice.publishDate)
                        : formatPublishDate(notice)}
                    </span>
                  </span>
                </td>

                {/* Last Date (date only on Winners tab) */}
                {showLastDateColumn && (() => {
                  const isExpiredDate = Boolean(
                    notice.lastDate && isNoticeExpired(notice.lastDate, nowDate)
                  );
                  return (
                    <td className="px-3 py-4 text-xs font-semibold font-sans whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold shadow-2xs border ${
                          isExpiredDate
                            ? "bg-rose-50 text-rose-800 border-rose-300/90"
                            : "bg-amber-50 text-amber-900 border-amber-300/90"
                        }`}
                      >
                        <Calendar
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isExpiredDate ? "text-rose-600" : "text-amber-600"
                          }`}
                        />
                        <span>
                          {isWinnersTab
                            ? formatDateOnlyDhaka(notice.lastDate)
                            : formatLastDate(notice)}
                        </span>
                      </span>
                    </td>
                  );
                })()}

                {/* Winner Date (Winners tab only) */}
                {showWinnerDateColumn && (
                  <td className="px-3 py-4 text-xs font-semibold font-sans whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-300/90 font-bold shadow-2xs">
                      <Calendar className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      <span>{formatWinnerDate(notice)}</span>
                    </span>
                  </td>
                )}

                {/* Actions */}
                <td className="px-3 py-4 text-right">
                  <div className="flex justify-end gap-2 items-center">
                    {/* Email Share Button */}
                    <EmailShareButton notice={notice} />

                    {/* Winner Selection Button for TABLE Pending Notices (Hidden for STAFF & OTM) */}
                    {!isStaffUser &&
                      (filter === "pending" ||
                        (notice.lastDate &&
                          isNoticeExpired(notice.lastDate, nowDate) &&
                          notice.category !== "LOTTERY_RESULT" &&
                          notice.category !== "OTM")) &&
                      notice.category !== "OTM" &&
                      notice.type === "TABLE" && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickViewNotice(notice);
                            initWinnersMode(notice);
                          }}
                          className="bg-amber-500 hover:bg-amber-600 text-white p-2 rounded-lg transition inline-flex items-center justify-center border-0 active:scale-95 shadow-sm cursor-pointer"
                          title="Select Winner & Send to Result"
                        >
                          <Trophy className="w-4 h-4 text-white" />
                        </button>
                      )}

                    {/* Winner Selection Button for Uploaded PDF / FILE Pending Notices Only (Hidden for STAFF, OTM & already-Winner notices) */}
                    {!isStaffUser &&
                      (filter === "pending" ||
                        (notice.lastDate &&
                          isNoticeExpired(notice.lastDate, nowDate) &&
                          notice.category !== "LOTTERY_RESULT" &&
                          notice.category !== "OTM")) &&
                      notice.category !== "LOTTERY_RESULT" &&
                      notice.category !== "OTM" &&
                      notice.status === "active" &&
                      notice.type === "FILE" && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickViewNotice(notice);
                            initFileWinnersMode(notice);
                          }}
                          className="bg-amber-500 hover:bg-amber-600 text-white p-2 rounded-lg transition inline-flex items-center justify-center border-0 active:scale-95 shadow-sm cursor-pointer"
                          title="Select PDF Winner & Publish Result"
                        >
                          <Trophy className="w-4 h-4 text-white" />
                        </button>
                      )}

                    <WhatsAppShareButton notice={notice} />

                    {/* Quick View */}
                    <button
                      type="button"
                      onClick={() => setQuickViewNotice(notice)}
                      className="bg-slate-600 hover:bg-slate-700 text-white p-2 rounded-lg transition inline-flex items-center justify-center border-0 active:scale-95 shadow-sm cursor-pointer"
                      title="Quick View"
                    >
                      <Eye className="w-4 h-4 text-white" />
                    </button>

                    <Link
                      href={`/admin/egp-notices/edit/${notice.id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition inline-flex items-center justify-center border-0 active:scale-95 shadow-sm"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4 text-white" />
                    </Link>

                    <DeleteButton id={notice.id} action={deleteNotice} />
                  </div>
                </td>
              </tr>
            );
          })}

          {notices.length === 0 && (
            <tr>
              <td colSpan={6 + (showLotteryPendingColumn ? 1 : 0) + (showDepartmentColumn ? 1 : 0) + (showYearColumn ? 1 : 0) + (showLastDateColumn ? 1 : 0) + (showWinnerDateColumn ? 1 : 0)} className="px-3 py-16 text-center text-slate-400 font-semibold text-sm">
                No procurement notices found. Create one to get started!
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* ---------------------------------------------------- */}
      {/* QUICK VIEW POPUP MODAL                               */}
      {/* ---------------------------------------------------- */}
      {quickViewNotice && (
        <div
          className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[1000] flex items-center justify-center p-4"
          onClick={resetModalState}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-6xl border border-slate-100 shadow-2xl flex flex-col max-h-[92vh] relative overflow-hidden animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--primary-color)] via-blue-500 to-purple-500" />

            {/* Header */}
            <div className="flex justify-between items-start gap-4 px-3 pt-7 pb-4 border-b border-slate-100 shrink-0">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {quickViewNotice.type === "FILE" && (
                    <span className="inline-flex items-center gap-1 text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md text-[10px] uppercase font-extrabold">
                      <FileDown className="w-3 h-3" /> File
                    </span>
                  )}
                  {quickViewNotice.type === "TEXT" && (
                    <span className="inline-flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md text-[10px] uppercase font-extrabold">
                      <FileText className="w-3 h-3" /> Text
                    </span>
                  )}
                  {quickViewNotice.type === "TABLE" && (
                    <span className="inline-flex items-center gap-1 text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md text-[10px] uppercase font-extrabold">
                      <FileSpreadsheet className="w-3 h-3" /> Table
                    </span>
                  )}
                  {(() => {
                    const effectiveTableData =
                      quickViewNotice.type === "FILE" && quickViewNotice.category !== "LOTTERY_RESULT"
                        ? null
                        : quickViewNotice.tableData;
                    const grpCount = getNoticeGroupCount(effectiveTableData, quickViewNotice.category);
                    if (grpCount > 0) {
                      return (
                        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md text-[10px] font-bold">
                          {toBengaliDigits(grpCount)} গ্রুপ
                        </span>
                      );
                    }
                    return null;
                  })()}
                  <span className={`px-2 py-0.5 text-[10px] rounded-md font-extrabold uppercase ${getStatusBadge(quickViewNotice).cls}`}>
                    {getStatusBadge(quickViewNotice).label}
                  </span>
                </div>
                <h3 className="text-slate-800 font-extrabold text-base leading-snug">
                  {quickViewNotice.title}
                </h3>
                <div className="flex items-center gap-3 text-xs text-slate-400 font-semibold flex-wrap">
                  <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded-md font-bold uppercase text-[10px]">
                    {quickViewNotice.category.replace("_", " ")}
                  </span>
                  {quickViewNotice.type === "TABLE" || quickViewNotice.year ? (
                    <span>Year: {normalizeFiscalYear(quickViewNotice.year, quickViewNotice.publishDate)}</span>
                  ) : null}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    Pub: {formatPublishDate(quickViewNotice)}
                  </span>
                  {quickViewNotice.lotteryDate && (
                    <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-extrabold uppercase text-[10px]">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Lottery: {(() => {
                        const d = new Date(quickViewNotice.lotteryDate);
                        if (isNaN(d.getTime())) return "N/A";
                        return new Intl.DateTimeFormat("en-GB", {
                          timeZone: "Asia/Dhaka",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric"
                        }).format(d).replace(/\//g, "-");
                      })()}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={resetModalState}
                className="shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-600 w-8 h-8 rounded-xl flex items-center justify-center transition border-0 cursor-pointer active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-6 min-h-0">
              {isSelectingFileWinners && fileWinnerTable ? (
                <div className="space-y-4">
                  {/* Top Info + Auto-Selected Lottery Date Bar */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
                    <p className="text-xs text-amber-800 font-bold leading-relaxed font-bangla m-0">
                      {fileWinnerTab === "pdf" ? (
                        <>
                          🏆 PDF Winner ফাইল আপলোড করুন: Excel-এ সাজিয়ে PDF তৈরি করে এখানে আপলোড দিন এবং <strong>Save Winners &amp; Publish</strong> ক্লিক করুন। পাবলিশ হলে Winner নোটিশে শুধুমাত্র আপনার আপলোডকৃত PDF দেখাবে (কোনো টেবিল দেখাবে না)।
                        </>
                      ) : (
                        <>
                          🏆 PDF নোটিশের বিজয়ী নির্বাচন করুন: নিচের LTM/OTM টেবিলে নির্বাচিত সারির তথ্য ও ডানপাশে <strong>WINNER LIST NAME</strong> কলামে বিজয়ীর নাম টাইপ করুন। আংশিক সেভ করতে <strong>Save Draft</strong> এবং চূড়ান্তভাবে প্রকাশ করতে <strong>Save Winners &amp; Publish</strong> ক্লিক করুন (পাবলিশ হলে PDF-এর বদলে শুধুমাত্র বিজয়ী টেবিল দেখাবে)।
                        </>
                      )}
                    </p>
                    <div className="flex items-center gap-2 shrink-0 bg-white border border-amber-200 rounded-xl px-3 py-1.5">
                      <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                        Lottery Date:
                      </label>
                      <div className="relative">
                        <input
                          ref={winnerLotteryDateRef}
                          type="text"
                          value={fileWinnerLotteryDate}
                          onChange={(e) => setFileWinnerLotteryDate(e.target.value)}
                          placeholder="DD-MM-YYYY"
                          className="bg-slate-50 border border-slate-200 focus:border-[var(--primary-color)] focus:bg-white outline-none rounded-lg pl-8 pr-2.5 py-1 text-xs font-bold text-slate-800 cursor-pointer w-[135px] transition"
                        />
                        <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Uploaded PDF Reference Preview */}
                  {quickViewNotice.filePath && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-100/90 border-b border-slate-200">
                        <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
                          Uploaded PDF Reference Preview
                        </span>
                        <div className="flex items-center gap-3">
                          <a
                            href={resolveNoticeFileUrl(quickViewNotice.filePath)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" /> Open Full File
                          </a>
                          <button
                            type="button"
                            onClick={() => setShowPdfRefPreview((prev) => !prev)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white hover:bg-slate-200/70 border border-slate-300 px-2.5 py-1 rounded-md transition cursor-pointer"
                          >
                            {showPdfRefPreview ? (
                              <>
                                <EyeOff className="w-3 h-3" /> Hide PDF
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3" /> Show PDF
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      {showPdfRefPreview && (
                        <div className="h-[300px] bg-white">
                          {(() => {
                            const resolvedUrl = resolveNoticeFileUrl(quickViewNotice.filePath);
                            const ext = quickViewNotice.filePath.split("?")[0].split(".").pop()?.toLowerCase();
                            if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext || "")) {
                              return (
                                <img
                                  src={resolvedUrl}
                                  alt={quickViewNotice.title}
                                  className="w-full h-full object-contain"
                                />
                              );
                            }
                            return (
                              <iframe
                                src={`${resolvedUrl}#toolbar=0`}
                                className="w-full h-full border-0"
                                title="PDF Reference"
                              />
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Winner Method Tab Buttons: PDF Winner File Upload vs Table Create Winner List Name */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setFileWinnerTab("pdf")}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer border ${
                        fileWinnerTab === "pdf"
                          ? "bg-emerald-600 !text-white border-emerald-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      PDF Winner File Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setFileWinnerTab("table")}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer border ${
                        fileWinnerTab === "table"
                          ? "bg-emerald-600 !text-white border-emerald-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Table Create Winner List Name
                    </button>
                  </div>

                  {fileWinnerTab === "pdf" ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                      {quickViewNotice.category === "LOTTERY_RESULT" &&
                        !quickViewNotice.tableData &&
                        quickViewNotice.filePath &&
                        !winnerPdfFile && (
                          <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-3.5 py-2.5 text-xs font-bold font-bangla">
                            <span>
                              ✓ এই নোটিশে বর্তমানে একটি Winner PDF পাবলিশ করা আছে। পরিবর্তন করতে নিচে নতুন PDF ফাইল আপলোড করুন।
                            </span>
                            <a
                              href={resolveNoticeFileUrl(quickViewNotice.filePath)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 hover:underline shrink-0 font-sans"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> View PDF
                            </a>
                          </div>
                        )}

                      <label
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const droppedFile = e.dataTransfer?.files?.[0] || null;
                          handleWinnerPdfFileSelect(droppedFile);
                        }}
                        className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-white rounded-2xl p-6 text-center cursor-pointer transition"
                      >
                        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <Upload className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-sm font-extrabold text-slate-800 m-0">
                            {winnerPdfFile ? winnerPdfFile.name : "Upload Winner Result PDF File"}
                          </p>
                          <p className="text-xs font-semibold text-slate-500 m-0 font-bangla">
                            {winnerPdfFile
                              ? `${(winnerPdfFile.size / (1024 * 1024)).toFixed(2).replace(/\.00$/, "")} MB — পরিবর্তন করতে আবার ক্লিক করুন বা ড্র্যাগ করুন`
                              : "Excel-এ সাজানো PDF ফাইল (.pdf) এখানে ক্লিক বা ড্র্যাগ করে আপলোড করুন (সর্বোচ্চ 10MB)"}
                          </p>
                        </div>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            const selected = e.target.files?.[0] || null;
                            handleWinnerPdfFileSelect(selected);
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>

                      {winnerPdfFile && winnerPdfPreviewUrl && (
                        <div className="rounded-xl border border-emerald-200 bg-white overflow-hidden">
                          <div className="flex items-center justify-between px-3.5 py-2 bg-emerald-50/80 border-b border-emerald-200">
                            <span className="text-[11px] font-extrabold text-emerald-800 uppercase tracking-wider truncate">
                              Selected Winner PDF Preview — {winnerPdfFile.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleWinnerPdfFileSelect(null)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-white hover:bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-md transition cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3 h-3" /> Remove
                            </button>
                          </div>
                          <div className="h-[380px] bg-white">
                            <iframe
                              src={`${winnerPdfPreviewUrl}#toolbar=0`}
                              className="w-full h-full border-0"
                              title="Selected Winner PDF Preview"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Compact Table Metadata Bar (matches LTM/OTM Print Header & Footer) */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                        Table Sub-Title
                      </label>
                      <input
                        type="text"
                        value={fileWinnerTable.subTitle}
                        onChange={(e) =>
                          setFileWinnerTable((prev) => (prev ? { ...prev, subTitle: e.target.value } : prev))
                        }
                        placeholder="e-TENDER NOTICE..."
                        className="w-full border border-slate-300 focus:border-emerald-500 outline-none rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                        BD / Pay Order To (Optional)
                      </label>
                      <input
                        type="text"
                        value={fileWinnerTable.payOrderTo}
                        onChange={(e) =>
                          setFileWinnerTable((prev) => (prev ? { ...prev, payOrderTo: e.target.value } : prev))
                        }
                        placeholder="Executive Engineer, ..."
                        className="w-full border border-slate-300 focus:border-emerald-500 outline-none rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                        Information / Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={fileWinnerTable.bottomWarning}
                        onChange={(e) =>
                          setFileWinnerTable((prev) => (prev ? { ...prev, bottomWarning: e.target.value } : prev))
                        }
                        placeholder="ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট..."
                        className="w-full border border-slate-300 focus:border-emerald-500 outline-none rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white font-bangla"
                      />
                    </div>
                  </div>

                  {/* Exact LTM/OTM Heading-Row Winner Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-700 m-0">
                        {fileWinnerTable.officeName || quickViewNotice.title} — মোট সারি: {toBengaliDigits(fileWinnerTable.rows.length)}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setFileWinnerTable((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  rows: [...prev.rows, createEmptyPdfWinnerRow(quickViewNotice)],
                                  winnerRowColors: [...(prev.winnerRowColors || []), "#ffffff"],
                                }
                              : prev
                          )
                        }
                        className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 !text-white text-xs font-bold px-3 py-1.5 rounded-lg transition cursor-pointer border-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Row
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr
                            style={{
                              backgroundColor: softenTableColor(
                                fileWinnerTable.headerBgColor,
                                DEFAULT_LIGHT_LTM_HEADER_BG
                              ),
                            }}
                          >
                            <th
                              style={{
                                backgroundColor: softenTableColor(
                                  fileWinnerTable.headerBgColor,
                                  DEFAULT_LIGHT_LTM_HEADER_BG
                                ),
                              }}
                              className="px-2.5 py-2 text-center font-bold border border-slate-300 text-[10px] uppercase tracking-wide !text-slate-800 whitespace-nowrap"
                            >
                              SL.NO
                            </th>
                            {fileWinnerTable.headers.map((h, i) => (
                              <th
                                key={i}
                                style={{
                                  backgroundColor: softenTableColor(
                                    fileWinnerTable.headerBgColor,
                                    DEFAULT_LIGHT_LTM_HEADER_BG
                                  ),
                                }}
                                className="px-2.5 py-2 text-left font-bold border border-slate-300 text-[10px] uppercase tracking-wide !text-slate-800 whitespace-normal"
                              >
                                {formatNoticeHeaderLabel(h, quickViewNotice.category)}
                              </th>
                            ))}
                            <th
                              style={{
                                backgroundColor: softenTableColor(
                                  fileWinnerTable.headerBgColor,
                                  DEFAULT_LIGHT_LTM_HEADER_BG
                                ),
                              }}
                              className="px-2 py-2 text-center font-bold border border-slate-300 text-[10px] uppercase !text-slate-800 w-10"
                            >
                              ✕
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {fileWinnerTable.rows.map((row, rIdx) => {
                            const winnerColIdx = fileWinnerTable.headers.length - 1;
                            const rowWinnerBg =
                              fileWinnerTable.winnerRowColors?.[rIdx] || "#ffffff";
                            return (
                              <tr
                                key={rIdx}
                                className={
                                  rIdx % 2 === 0 ? "bg-white" : "bg-slate-50/70"
                                }
                              >
                                <td className="px-2 py-2 border border-slate-200 text-center font-bold text-slate-800">
                                  {rIdx + 1}
                                </td>
                                {fileWinnerTable.headers.map((hdr, cIdx) => {
                                  const isWinnerCell = cIdx === winnerColIdx;
                                  const isDescCell = cIdx === 1;
                                  const isMethodCell = cIdx === 3;
                                  const isNarrowCell = cIdx === 0 || cIdx === 4 || cIdx === 5 || cIdx === 6 || cIdx === 7;
                                  const val = row[cIdx] ?? "";
                                  const updateCell = (nextVal: string) => {
                                    setFileWinnerTable((prev) => {
                                      if (!prev) return prev;
                                      const nextRows = prev.rows.map((r, ri) => {
                                        if (ri !== rIdx) return r;
                                        const copy = [...r];
                                        copy[cIdx] = nextVal;
                                        return copy;
                                      });
                                      return { ...prev, rows: nextRows };
                                    });
                                  };

                                  return (
                                    <td
                                      key={cIdx}
                                      style={isWinnerCell ? { backgroundColor: rowWinnerBg } : undefined}
                                      className="p-1.5 border border-slate-200 align-top"
                                    >
                                      {isWinnerCell ? (
                                        <div className="space-y-1.5 min-w-[185px]">
                                          <input
                                            type="text"
                                            value={val}
                                            placeholder="Type Winner..."
                                            onChange={(e) => updateCell(e.target.value)}
                                            style={{ backgroundColor: rowWinnerBg }}
                                            className="w-full border border-slate-300 focus:border-emerald-500 outline-none rounded-md px-2 py-1.5 text-xs font-bold text-slate-900"
                                          />
                                          <div className="flex items-center gap-1 flex-wrap">
                                            {WINNER_ROW_BG_PRESETS.map((preset) => {
                                              const isActive =
                                                rowWinnerBg.toLowerCase() === preset.hex.toLowerCase();
                                              return (
                                                <button
                                                  key={preset.hex}
                                                  type="button"
                                                  title={`Winner cell color: ${preset.name}`}
                                                  onClick={() =>
                                                    setFileWinnerTable((prev) => {
                                                      if (!prev) return prev;
                                                      const nextColors = prev.rows.map(
                                                        (_, ri) =>
                                                          ri === rIdx
                                                            ? preset.hex
                                                            : prev.winnerRowColors?.[ri] || "#ffffff"
                                                      );
                                                      return { ...prev, winnerRowColors: nextColors };
                                                    })
                                                  }
                                                  style={{
                                                    backgroundColor: preset.hex,
                                                    borderColor: preset.swatchBorder,
                                                  }}
                                                  className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                                                    isActive
                                                      ? "ring-2 ring-slate-700 ring-offset-1 scale-110"
                                                      : "hover:scale-110"
                                                  }`}
                                                />
                                              );
                                            })}
                                          </div>
                                        </div>
                                      ) : isDescCell ? (
                                        <textarea
                                          rows={2}
                                          value={val}
                                          placeholder="Brief Description of Works..."
                                          onChange={(e) => updateCell(e.target.value)}
                                          className="w-full min-w-[230px] border border-slate-300 focus:border-emerald-500 outline-none rounded-md px-2 py-1 text-xs font-medium text-slate-800 bg-white resize-y"
                                        />
                                      ) : (
                                        <input
                                          type="text"
                                          value={val}
                                          placeholder={hdr}
                                          onChange={(e) => updateCell(e.target.value)}
                                          onBlur={(e) => {
                                            const cleaned = isCurrencyColumn(hdr)
                                              ? stripAmountDecimals(e.target.value)
                                              : stripPointZeroZero(e.target.value);
                                            if (cleaned !== e.target.value) updateCell(cleaned);
                                          }}
                                          className={`w-full border border-slate-300 focus:border-emerald-500 outline-none rounded-md px-2 py-1.5 text-xs font-medium text-slate-800 bg-white ${
                                            isMethodCell
                                              ? "min-w-[68px] text-center font-bold"
                                              : isNarrowCell
                                                ? "min-w-[95px]"
                                                : "min-w-[125px]"
                                          }`}
                                        />
                                      )}
                                    </td>
                                  );
                                })}
                                <td className="p-1.5 border border-slate-200 text-center align-middle">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setFileWinnerTable((prev) => {
                                        if (!prev) return prev;
                                        return {
                                          ...prev,
                                          rows:
                                            prev.rows.length > 1
                                              ? prev.rows.filter((_, ri) => ri !== rIdx)
                                              : [createEmptyPdfWinnerRow(quickViewNotice)],
                                          winnerRowColors:
                                            prev.rows.length > 1
                                              ? (prev.winnerRowColors || []).filter((_, ri) => ri !== rIdx)
                                              : ["#ffffff"],
                                        };
                                      })
                                    }
                                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer border-0 bg-transparent"
                                    title="Remove Row"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                    </>
                  )}
                </div>
              ) : isSelectingWinners && tempTableData ? (
                <div className="space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
                    <p className="text-xs text-amber-800 font-bold leading-relaxed font-bangla m-0">
                      🏆 বিজয়ী নির্বাচন করুন: নিচে টেবিলের <strong>WINNER LIST NAME</strong> কলামের ইনপুট বক্সে বিজয়ী ঠিকাদারের নাম টাইপ করুন। আংশিক নাম লিখে <strong>Save Draft</strong> করলে নোটিশটি Pending ট্যাবে থাকবে এবং পরে বাকিগুলো যুক্ত করে <strong>Save Winners &amp; Publish</strong> করতে পারবেন।
                    </p>
                    <div className="flex items-center gap-2 shrink-0 bg-white border border-amber-200 rounded-xl px-3 py-1.5">
                      <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                        Lottery Date:
                      </label>
                      <div className="relative">
                        <input
                          ref={winnerLotteryDateRef}
                          type="text"
                          value={tableWinnerLotteryDate}
                          onChange={(e) => setTableWinnerLotteryDate(e.target.value)}
                          placeholder="DD-MM-YYYY"
                          className="bg-slate-50 border border-slate-200 focus:border-[var(--primary-color)] focus:bg-white outline-none rounded-lg pl-8 pr-2.5 py-1 text-xs font-bold text-slate-800 cursor-pointer w-[135px] transition"
                        />
                        <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {tempTableData.tables.map((table: any, tIdx: number) => {
                    const headerBg = softenTableColor(table.headerBgColor, DEFAULT_LIGHT_LTM_HEADER_BG);
                    const headers = table.headers || [];
                    const rows = table.rows || [];
                    const winnerColIdx = headers.findIndex((h: string) =>
                      h.toUpperCase().replace(/\./g, "").includes("WINNER")
                    );
                    const hasSl = headers.some((h: string) => {
                      const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
                      return norm === "slno" || norm === "sl";
                    });

                    return (
                      <div key={tIdx} className="space-y-2">
                        {table.officeName && (
                          <p className="text-xs font-bold text-slate-700 text-center">{table.officeName}</p>
                        )}
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr style={{ backgroundColor: headerBg }} className={getHeaderTextColor(headerBg)}>
                                {!hasSl && (
                                  <th
                                    style={{ backgroundColor: headerBg }}
                                    className={`px-3 py-2 text-left font-bold border border-slate-200 text-[10px] uppercase tracking-wide whitespace-normal ${getHeaderTextColor(headerBg) === "text-white" ? "!text-white" : "!text-slate-800"
                                      }`}
                                  >
                                    SL No
                                  </th>
                                )}
                                {headers.map((h: string, i: number) => (
                                  <th
                                    key={i}
                                    style={{ backgroundColor: headerBg }}
                                    className={`px-3 py-2 text-left font-bold border border-slate-200 text-[10px] uppercase tracking-wide whitespace-normal ${getHeaderTextColor(headerBg) === "text-white" ? "!text-white" : "!text-slate-800"
                                      }`}
                                  >
                                    {formatNoticeHeaderLabel(h, quickViewNotice.category, table.type)}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row: string[], rIdx: number) => {
                                const rowWinnerBg =
                                  table.winnerRowColors?.[rIdx] || "#ffffff";
                                return (
                                  <tr
                                    key={rIdx}
                                    className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                                  >
                                    {!hasSl && (
                                      <td className="px-3 py-2 border border-slate-200 text-slate-800 font-bold">
                                        {rIdx + 1}
                                      </td>
                                    )}
                                    {row.map((cell: string, cIdx: number) => {
                                      const isWinnerCell = cIdx === winnerColIdx;
                                      return (
                                        <td
                                          key={cIdx}
                                          style={isWinnerCell ? { backgroundColor: rowWinnerBg } : undefined}
                                          className="px-3 py-2 border border-slate-200 text-slate-800 align-top"
                                        >
                                          {isWinnerCell ? (
                                            <div className="space-y-1.5 min-w-[185px]">
                                              <input
                                                type="text"
                                                value={cell}
                                                placeholder="Type Winner..."
                                                onChange={(e) => {
                                                  const val = e.target.value;
                                                  const nextTables = tempTableData.tables.map((t: any, tI: number) => {
                                                    if (tI !== tIdx) return t;
                                                    const nextRows = t.rows.map((r: any, rI: number) => {
                                                      if (rI !== rIdx) return r;
                                                      const nextRow = [...r];
                                                      nextRow[cIdx] = val;
                                                      return nextRow;
                                                    });
                                                    return { ...t, rows: nextRows };
                                                  });
                                                  setTempTableData({ ...tempTableData, tables: nextTables });
                                                }}
                                                style={{ backgroundColor: rowWinnerBg }}
                                                className="border border-slate-300 focus:border-emerald-500 outline-none rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 w-full"
                                              />
                                              <div className="flex items-center gap-1 flex-wrap">
                                                {WINNER_ROW_BG_PRESETS.map((preset) => {
                                                  const isActive =
                                                    rowWinnerBg.toLowerCase() === preset.hex.toLowerCase();
                                                  return (
                                                    <button
                                                      key={preset.hex}
                                                      type="button"
                                                      title={`Winner cell color: ${preset.name}`}
                                                      onClick={() => {
                                                        const nextTables = tempTableData.tables.map(
                                                          (t: any, tI: number) => {
                                                            if (tI !== tIdx) return t;
                                                            const nextColors = (t.rows || []).map(
                                                              (_: any, rI: number) =>
                                                                rI === rIdx
                                                                  ? preset.hex
                                                                  : t.winnerRowColors?.[rI] || "#ffffff"
                                                            );
                                                            return { ...t, winnerRowColors: nextColors };
                                                          }
                                                        );
                                                        setTempTableData({ ...tempTableData, tables: nextTables });
                                                      }}
                                                      style={{
                                                        backgroundColor: preset.hex,
                                                        borderColor: preset.swatchBorder,
                                                      }}
                                                      className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                                                        isActive
                                                          ? "ring-2 ring-slate-700 ring-offset-1 scale-110"
                                                          : "hover:scale-110"
                                                      }`}
                                                    />
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          ) : (
                                            formatCellValue(cell, headers[cIdx] || "")
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                renderPreviewContent(quickViewNotice)
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3 shrink-0 bg-slate-50/60">
              {isSelectingFileWinners && fileWinnerTable ? (
                <>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {fileWinnerTab === "pdf" ? (
                      <>
                        <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" /> PDF Winner File Upload Mode
                        </span>
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bangla">
                          {winnerPdfFile
                            ? `✓ ${winnerPdfFile.name}`
                            : quickViewNotice.category === "LOTTERY_RESULT" &&
                                !quickViewNotice.tableData &&
                                quickViewNotice.filePath
                              ? "✓ বর্তমান Winner PDF সংযুক্ত"
                              : "Winner PDF ফাইল সিলেক্ট করুন"}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-xs font-semibold text-amber-600 flex items-center gap-1.5">
                          🏆 PDF Winner Table Mode
                        </span>
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 rounded-full font-bangla">
                          বিজয়ী পূরণ:{" "}
                          {toBengaliDigits(
                            fileWinnerTable.rows.filter(
                              (r) => (r[fileWinnerTable.headers.length - 1] || "").trim() !== ""
                            ).length
                          )}{" "}
                          / {toBengaliDigits(fileWinnerTable.rows.length)}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {fileWinnerTab === "table" && (
                      <button
                        type="button"
                        disabled={submitWinnersLoading}
                        onClick={() => handleSaveFileWinners("draft")}
                        className="bg-amber-500 hover:bg-amber-600 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0 flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {submitWinnersLoading && savingAction === "draft" ? "Saving Draft..." : "Save Draft"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetModalState}
                      className="bg-slate-500 hover:bg-slate-600 text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitWinnersLoading}
                      onClick={() => handleSaveFileWinners("publish")}
                      className="bg-emerald-600 hover:bg-emerald-700 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0 flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {submitWinnersLoading && savingAction === "publish" ? "Publishing..." : "Save Winners & Publish"}
                    </button>
                  </div>
                </>
              ) : isSelectingWinners && tempTableData ? (
                <>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-semibold text-amber-600 animate-pulse flex items-center gap-1.5">
                      ⚙ Winner Select Draw Mode Active...
                    </span>
                    {(() => {
                      let totalRows = 0;
                      let filledRows = 0;
                      (tempTableData.tables || []).forEach((t: any) => {
                        const wIdx = (t.headers || []).findIndex((h: string) =>
                          h.toUpperCase().replace(/\./g, "").includes("WINNER")
                        );
                        const rowsArr = t.rows || [];
                        totalRows += rowsArr.length;
                        if (wIdx !== -1) {
                          filledRows += rowsArr.filter(
                            (r: string[]) => r[wIdx] && r[wIdx].trim() !== ""
                          ).length;
                        }
                      });
                      return (
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 rounded-full font-bangla">
                          বিজয়ী পূরণ: {toBengaliDigits(filledRows)} / {toBengaliDigits(totalRows)}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={submitWinnersLoading}
                      onClick={() => handleSaveWinners("draft")}
                      className="bg-amber-500 hover:bg-amber-600 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0 flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {submitWinnersLoading && savingAction === "draft" ? "Saving Draft..." : "Save Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={resetModalState}
                      className="bg-slate-500 hover:bg-slate-600 text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitWinnersLoading}
                      onClick={() => handleSaveWinners("publish")}
                      className="bg-emerald-600 hover:bg-emerald-700 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0 flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {submitWinnersLoading && savingAction === "publish" ? "Publishing..." : "Save Winners & Publish"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    href={`/egp-notice/${quickViewNotice.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-xs font-bold !text-secondary bg-slate-500 hover:bg-slate-600 px-3 py-2 rounded-lg transition active:scale-95"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Public Page
                  </Link>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={resetModalState}
                      className="bg-slate-500 hover:bg-slate-600 text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0"
                    >
                      Close
                    </button>

                    {!isStaffUser && quickViewNotice.type === "TABLE" && filter === "pending" && (
                      <button
                        type="button"
                        onClick={() => initWinnersMode(quickViewNotice)}
                        className="bg-amber-500 hover:bg-amber-600 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 border-0 cursor-pointer"
                      >
                        🏆 Manage Winners
                      </button>
                    )}

                    {!isStaffUser &&
                      quickViewNotice.type === "FILE" &&
                      filter === "pending" &&
                      quickViewNotice.status === "active" &&
                      quickViewNotice.category !== "LOTTERY_RESULT" &&
                      quickViewNotice.category !== "OTM" && (
                        <button
                          type="button"
                          onClick={() => initFileWinnersMode(quickViewNotice)}
                          className="bg-amber-500 hover:bg-amber-600 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 border-0 cursor-pointer"
                        >
                          🏆 Select Winners
                        </button>
                      )}

                    <Link
                      href={`/admin/egp-notices/edit/${quickViewNotice.id}`}
                      className="bg-blue-600 hover:bg-blue-700 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 inline-flex items-center gap-1.5 border-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Off-screen PDF Capture Area */}
      {quickViewNotice && tempTableData && (
        <div
          id="pdf-render-capture"
          className="bg-white text-black p-10 space-y-6"
          style={{
            position: "absolute",
            left: "-9999px",
            top: "-9999px",
            width: "1250px",
            color: "#000000",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Force strict light mode rendering inside PDF capture element */}
          <style dangerouslySetInnerHTML={{
            __html: `
            #pdf-render-capture,
            #pdf-render-capture *:not(th) {
              color: #000000 !important;
              border-color: #cbd5e1 !important;
            }
            #pdf-render-capture table {
              background-color: #ffffff !important;
              width: 100% !important;
            }
            #pdf-render-capture th {
              border-color: #cbd5e1 !important;
              font-size: 14.8px !important;
            }
            #pdf-render-capture td {
              color: #000000 !important;
              font-size: 14.5px !important;
            }
          `}} />
          {/* Header */}
          <div className="text-center pb-4 border-b-2 border-[#1b4332] space-y-1">
            <h1 className="text-2xl font-black text-slate-900 leading-tight">
              {stripNoticeDepartmentTag(quickViewNotice.title)}
            </h1>
            <p className="text-sm font-bold text-slate-700">
              Lottery Winner Result Publication
            </p>
            <div className="flex justify-between text-[11px] font-semibold text-slate-500 pt-2 px-2">
              <span>Category: {quickViewNotice.category.replace("_", " ")}</span>
              {quickViewNotice.year && <span>Year: {quickViewNotice.year}</span>}
              <span>Publish Date: {formatPublishDate(quickViewNotice)}</span>
            </div>
          </div>

          {/* Tables */}
          {tempTableData.tables.map((table: any, tIdx: number) => {
            const headerBg = softenTableColor(table.headerBgColor, DEFAULT_LIGHT_LTM_HEADER_BG);
            const rawHeaders = table.headers || [];
            const rawRows = table.rows || [];
            const excludedCols = new Set<number>();
            rawHeaders.forEach((h: string, idx: number) => {
              if (isBankCreditColumn(h)) excludedCols.add(idx);
            });
            const headers =
              excludedCols.size > 0
                ? rawHeaders.filter((_: string, idx: number) => !excludedCols.has(idx))
                : rawHeaders;
            const rows =
              excludedCols.size > 0
                ? rawRows.map((r: string[]) =>
                    Array.isArray(r) ? r.filter((_: string, idx: number) => !excludedCols.has(idx)) : r
                  )
                : rawRows;
            const winnerColIdx = headers.findIndex((h: string) =>
              h.toUpperCase().replace(/\./g, "").includes("WINNER")
            );
            const hasSl = headers.some((h: string) => {
              const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
              return norm === "slno" || norm === "sl";
            });

            const getHeaderTextColorHex = (bgColor: string) => {
              const cls = getHeaderTextColor(bgColor);
              return cls === "text-white" ? "#ffffff" : "#1e293b";
            };

            const pairedRows: Array<{ row: string[]; winnerBg: string }> = (rows || []).map(
              (row: string[], origIdx: number) => ({
                row,
                winnerBg: table.winnerRowColors?.[origIdx] || "#ffffff",
              }),
            );
            const displayPairedRows = sortWinnerPairedRowsFirst(
              pairedRows,
              headers,
              winnerColIdx
            );

            return (
              <div key={tIdx} className="space-y-2.5">
                {table.officeName && (
                  <p className="text-sm font-bold text-slate-800 text-center">
                    {stripNoticeDepartmentTag(table.officeName)}
                  </p>
                )}
                {table.subTitle && (
                  <p className="text-xs font-semibold text-slate-600 text-center -mt-1">
                    {table.subTitle}
                  </p>
                )}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: headerBg }} className="border-b border-slate-300">
                        {!hasSl && (
                          <th
                            style={{ backgroundColor: headerBg, color: getHeaderTextColorHex(headerBg) }}
                            className="px-3 py-2 text-center font-bold border-r border-slate-300 text-[14.8px] tracking-wide"
                          >
                            SL No
                          </th>
                        )}
                        {headers.map((h: string, i: number) => (
                          <th
                            key={i}
                            style={{ backgroundColor: headerBg, color: getHeaderTextColorHex(headerBg) }}
                            className={`px-3 py-2 font-bold border-r border-slate-300 text-[14.8px] tracking-wide ${(h || "").toLowerCase().includes("winner") ? "text-center" : "text-left"}`}
                          >
                            {formatNoticeHeaderLabel(h, quickViewNotice.category, table.type)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {displayPairedRows.map(({ row, winnerBg }: { row: string[]; winnerBg: string }, rIdx: number) => {
                        const resolvedWinnerBg =
                          winnerBg && winnerBg.toLowerCase() !== "#ffffff"
                            ? softenTableColor(winnerBg, "#ffffff", 224)
                            : "#ffffff";
                        return (
                          <tr key={rIdx} className="bg-white font-bold">
                            {!hasSl && (
                              <td
                                style={{ backgroundColor: "#ffffff" }}
                                className="px-3 py-2 border-r border-b border-slate-300 text-slate-800 text-[14.5px] font-bold text-center"
                              >
                                {rIdx + 1}
                              </td>
                            )}
                            {row.map((cell: string, cIdx: number) => {
                              const isWinnerCell = cIdx === winnerColIdx;
                              return (
                                <td
                                  key={cIdx}
                                  style={{ backgroundColor: isWinnerCell ? resolvedWinnerBg : "#ffffff" }}
                                  className={`px-3 py-2 border-r border-b border-slate-300 text-slate-800 text-[14.5px] ${
                                    isWinnerCell ? "whitespace-pre-line text-center" : ""
                                  }`}
                                >
                                  {isWinnerCell
                                    ? formatWinnerNameTwoWordsPerLine(
                                        isSelectedWinnerValue(cell)
                                          ? cell
                                          : PENDING_WINNER_LABEL
                                      )
                                    : formatCellValue(cell, headers[cIdx] || "")}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}

          {/* Footer */}
          <div className="pt-6 border-t border-slate-200 text-center text-[10px] text-slate-400 font-semibold">
            Generated by BTC Web Portal. Verify results at /egp-notice/{quickViewNotice.id}
          </div>
        </div>
      )}

    </>
  );
}
