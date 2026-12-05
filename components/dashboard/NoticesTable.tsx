"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { deleteNotice, saveNoticeWinners } from "@/app/actions/notices";
import {
  parseNoticeTableData,
  serializeNoticeTableData,
  tableSpecToRowsArray,
  normalizeNoticeTableData,
} from "@/lib/tableEngine/normalizer";
import { sortRowsByTenderIdAsc } from "@/lib/tableEngine/sortRows";
import { isNoticeExpired } from "@/lib/date";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";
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
  X,
  ExternalLink,
  CheckCircle2,
  Trophy,
} from "lucide-react";

interface Notice {
  id: string;
  title: string;
  category: string;
  year?: string | null;
  status: string;
  publishDate?: Date | null;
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

      if (num % 1 === 0) {
        return num.toLocaleString("en-IN");
      } else {
        return num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, "");
      }
    }
  }
  return str;
};

const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBengaliDigits = (numStr: string | number) =>
  numStr.toString().replace(/\d/g, (d) => bengaliDigits[parseInt(d)]);

const getNoticeGroupCount = (tableData?: string | null, category?: string): number => {
  if (!tableData) return 0;
  try {
    const v3Data = parseNoticeTableData(tableData);
    if (v3Data.tables && v3Data.tables.length > 0) {
      return v3Data.tables.reduce((acc: number, t: any) => {
        const { headers, rows } = tableSpecToRowsArray(t);
        const winnerColIdx = (headers || []).findIndex((h: string) =>
          h.toUpperCase().replace(/\./g, "").includes("WINNER")
        );
        const isWinnerNotice = (category || "").toLowerCase().includes("result") || t.tableType === "LOTTERY_RESULT";
        const winningRows = winnerColIdx !== -1 ? (rows || []).filter((r: any) => r[winnerColIdx] && r[winnerColIdx].trim() !== "") : [];
        const displayRows = isWinnerNotice && winningRows.length > 0 ? winningRows : (rows || []);
        return acc + displayRows.length;
      }, 0);
    }
  } catch {
    // fallback
  }
  return 0;
};

const getHeaderTextColor = (bgColor: string) => {
  if (!bgColor) return "text-white";
  const lower = bgColor.toLowerCase().trim();
  const lightColors = ["#ffffff", "#fff", "#22d3ee", "#34d399", "#4ade80", "#fef08a", "#a7f3d0", "#bae6fd", "#fecdd3", "#ccffff"];
  return lightColors.includes(lower) ? "text-slate-800" : "text-white";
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
        };
      });
      return (
        <div className="space-y-6 custom-table-preview">
          {tables.map((table: any, tIdx: number) => {
            const headerBg = table.headerBgColor;
            const isCustomHeader = !!headerBg;
            const headers = table.headers || [];
            const rows = table.rows || [];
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
              return parseFloat(val.toString().replace(/,/g, "")) || 0;
            };

            const formatMoney = (val: number) => {
              if (val >= 10000000) { // 1 Crore
                const crVal = val / 10000000;
                return `${parseFloat(crVal.toFixed(2))} Cr`;
              } else if (val >= 100000) { // 1 Lakh
                const lacVal = val / 100000;
                return `${parseFloat(lacVal.toFixed(2))} Lac`;
              }
              if (val % 1 === 0) {
                return val.toLocaleString("en-IN");
              } else {
                return val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, "");
              }
            };

            const isWinnerNotice =
              category === "LOTTERY_RESULT" ||
              table.type === "LOTTERY_RESULT";
            const winningRows =
              winnerColIdx !== -1
                ? (rows || []).filter(
                  (r: string[]) => r[winnerColIdx] && r[winnerColIdx].trim() !== "",
                )
                : [];
            const displayRows = sortRowsByTenderIdAsc(
              isWinnerNotice && winningRows.length > 0 ? winningRows : rows,
              headers,
            );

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
                  <p className="text-xs font-bold text-slate-700 text-center">{table.officeName}</p>
                )}
                {table.subTitle && (
                  <p className="text-[10px] font-semibold text-slate-500 text-center -mt-1.5">{table.subTitle}</p>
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
                            className={`px-3 py-2 text-left font-bold whitespace-nowrap border text-[10px] uppercase tracking-wide border-slate-200 ${getHeaderTextColor(headerBg || "#1b4332") === "text-white" ? "!text-white" : "!text-slate-800"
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
                      {displayRows.map((row: string[], rIdx: number) => {
                        const isWinnerRow = winnerColIdx !== -1 && row[winnerColIdx] && row[winnerColIdx].trim() !== "";
                        return (
                          <tr
                            key={rIdx}
                            className={
                              isWinnerRow
                                ? "bg-[#fffbeb] font-bold border-l-4 border-l-amber-500"
                                : rIdx % 2 === 0
                                  ? "bg-white"
                                  : "bg-slate-50"
                            }
                          >
                            {!hasSl && (
                              <td
                                style={isWinnerRow ? { backgroundColor: "#fffbeb" } : table.columnColors?.[0] ? { backgroundColor: table.columnColors[0] } : undefined}
                                className="px-3 py-2 border border-slate-200 !text-slate-800 text-left whitespace-normal font-bold"
                              >
                                {rIdx + 1}
                              </td>
                            )}
                            {row.map((cell: string, cIdx: number) => {
                              const cellBg = isWinnerRow ? "#fffbeb" : table.columnColors?.[cIdx];
                              const isDesc = (headers[cIdx] || "").toLowerCase().includes("description");
                              const isCurrency = isCurrencyColumn(headers[cIdx] || "");
                              const isWinnerCell = cIdx === winnerColIdx;
                              return (
                                <td
                                  key={cIdx}
                                  style={cellBg ? { backgroundColor: cellBg } : undefined}
                                  className={`px-3 py-2 border border-slate-200 !text-slate-800 ${isDesc ? "whitespace-normal min-w-[220px]" : "whitespace-normal"
                                    } ${isCurrency ? "text-right" : "text-left"}`}
                                >
                                  {isWinnerCell && isWinnerRow && <span className="inline-block mr-1">🏆</span>}
                                  {formatCellValue(cell, headers[cIdx] || "")}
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
                          ? "bg-[#fffbeb] font-bold border-l-4 border-l-amber-500"
                          : rIdx % 2 === 0
                            ? "bg-white"
                            : "bg-slate-50"
                      }
                    >
                      {!hasSl && (
                        <td
                          style={isWinnerRow ? { backgroundColor: "#fffbeb" } : parsed.columnColors?.[0] ? { backgroundColor: parsed.columnColors[0] } : undefined}
                          className="px-3 py-2 border border-slate-200 !text-slate-800 text-left whitespace-normal font-bold"
                        >
                          {rIdx + 1}
                        </td>
                      )}
                      {row.map((cell: string, cIdx: number) => {
                        const cellBg = isWinnerRow ? "#fffbeb" : parsed.columnColors?.[cIdx];
                        const isDesc = (headers?.[cIdx] || "").toLowerCase().includes("description");
                        const isWinnerCell = cIdx === winnerColIdx;
                        return (
                          <td
                            key={cIdx}
                            style={cellBg ? { backgroundColor: cellBg } : undefined}
                            className={`px-3 py-2 border border-slate-200 !text-slate-800 ${isDesc ? "whitespace-normal min-w-[220px]" : "whitespace-normal"
                              }`}
                          >
                            {isWinnerCell && isWinnerRow && <span className="inline-block mr-1">🏆</span>}
                            {cell}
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
                        ? "bg-[#fffbeb] font-bold border-l-4 border-l-amber-500"
                        : rIdx % 2 === 0
                          ? "bg-white"
                          : "bg-slate-50"
                    }
                  >
                    {!hasSl && (
                      <td
                        style={isWinnerRow ? { backgroundColor: "#fffbeb" } : parsed.columnColors?.[0] ? { backgroundColor: parsed.columnColors[0] } : undefined}
                        className="px-3 py-2 border border-slate-200 !text-slate-800 text-left whitespace-normal font-bold"
                      >
                        {rIdx + 1}
                      </td>
                    )}
                    {row.map((cell: string, cIdx: number) => {
                      const cellBg = isWinnerRow ? "#fffbeb" : parsed.columnColors?.[cIdx];
                      const isDesc = (headers?.[cIdx] || "").toLowerCase().includes("description");
                      const isWinnerCell = cIdx === winnerColIdx;
                      return (
                        <td
                          key={cIdx}
                          style={cellBg ? { backgroundColor: cellBg } : undefined}
                          className={`px-3 py-2 border border-slate-200 !text-slate-800 ${isDesc ? "whitespace-normal min-w-[220px]" : "whitespace-normal"
                            }`}
                        >
                          {isWinnerCell && isWinnerRow && <span className="inline-block mr-1">🏆</span>}
                          {cell}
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

// -----------------------------------------------
// Main Component
// -----------------------------------------------
export default function NoticesTable({ notices, startIndex, now }: NoticesTableProps) {
  const searchParams = useSearchParams();
  const filter = searchParams?.get("filter") || "all";
  const nowDate = new Date(now);
  const [quickViewNotice, setQuickViewNotice] = useState<Notice | null>(null);

  const [isSelectingWinners, setIsSelectingWinners] = useState(false);
  const [tempTableData, setTempTableData] = useState<any>(null);
  const [submitWinnersLoading, setSubmitWinnersLoading] = useState(false);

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
    return dateStr;
  };

  const initWinnersMode = (notice: Notice) => {
    try {
      const v3Data = parseNoticeTableData(notice.tableData);
      let tables: any[] = [];
      if (v3Data.tables && v3Data.tables.length > 0) {
        tables = v3Data.tables.map((table: any) => {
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
          };
        });
      }

      // Ensure "WINNER LIST NAME" column exists in each table
      const updatedTables = tables.map((table: any) => {
        const headers = [...(table.headers || [])];
        const rows = (table.rows || []).map((r: any) => Array.isArray(r) ? [...r] : []);
        const columnColors = [...(table.columnColors || [])];

        const winnerColIdx = headers.findIndex((h: string) => h.toUpperCase().replace(/\./g, "").includes("WINNER"));
        if (winnerColIdx === -1) {
          headers.push("WINNER LIST NAME");
          columnColors.push("#fde047");
          rows.forEach((r: any) => r.push(""));
        }
        return {
          ...table,
          type: "LOTTERY_RESULT",
          headers,
          rows,
          columnColors
        };
      });

      setTempTableData({
        version: "v2",
        tables: updatedTables
      });
      setIsSelectingWinners(true);
    } catch (err) {
      console.error("Failed to initialize winner selection mode", err);
    }
  };

  const handleSaveWinners = async () => {
    if (!quickViewNotice) return;
    setSubmitWinnersLoading(true);
    try {
      let pdfBase64 = "";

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

      const v3Payload = normalizeNoticeTableData(tempTableData);
      const res = await saveNoticeWinners(quickViewNotice.id, serializeNoticeTableData(v3Payload), pdfBase64);
      if (res.success) {
        alert(res.message);
        setQuickViewNotice(null);
        setIsSelectingWinners(false);
        setTempTableData(null);
        window.location.reload();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      console.error("Failed to save winners and generate PDF:", err);
      alert(`Failed to save winners: ${err?.message || err}`);
    } finally {
      setSubmitWinnersLoading(false);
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
    if (isExpired && notice.category === "OTM") {
      return { label: "Expired", cls: "bg-rose-50 text-rose-600 border border-rose-100" };
    }
    if (isExpired) {
      return { label: "Pending", cls: "bg-purple-50 text-purple-600 border border-purple-100" };
    }

    return { label: "Active", cls: "bg-emerald-50 text-emerald-600 border border-emerald-100" };
  };

  // Render preview content inside the Quick View modal
  const renderPreviewContent = (notice: Notice) => {
    // Table — render inline first (avoids PDF iframe cut-off/dark-theme issues)
    if (notice.tableData) {
      return <TableDataPreview tableData={notice.tableData} category={notice.category} />;
    }

    // File (image or PDF)
    if (notice.filePath) {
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
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Category</th>
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Year</th>
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs">Status</th>
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Publish Date</th>
            {(filter === "all" || filter === "published" || filter === "live-otm") && (
              <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Last Date</th>
            )}
            <th className="px-3 py-4 font-bold text-slate-500 uppercase tracking-wider text-xs whitespace-nowrap">Lottery Date</th>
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
                        const grpCount = getNoticeGroupCount(notice.tableData, notice.category);
                        if (grpCount > 0) {
                          return (
                            <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded text-[11px] font-bold">
                              {toBengaliDigits(grpCount)} গ্রুপ
                            </span>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                </td>

                {/* Category */}
                <td className="px-3 py-4">
                  <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs rounded-full font-bold uppercase tracking-wider">
                    {notice.category.replace("_", " ")}
                  </span>
                </td>

                {/* Year */}
                <td className="px-3 py-4 text-slate-600 text-sm font-semibold">{notice.year || "N/A"}</td>

                {/* Status */}
                <td className="px-3 py-4">
                  <span className={`px-2.5 py-1 text-xs rounded-full font-bold uppercase tracking-wider ${statusBadge.cls}`}>
                    {statusBadge.label}
                  </span>
                </td>

                {/* Publish Date */}
                <td className="px-3 py-4 text-slate-400 text-xs font-semibold font-sans whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span>{formatPublishDate(notice)}</span>
                  </div>
                </td>

                {/* Last Date */}
                {(filter === "all" || filter === "published" || filter === "live-otm") && (
                  <td className="px-3 py-4 text-slate-400 text-xs font-semibold font-sans whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span>{formatLastDate(notice)}</span>
                    </div>
                  </td>
                )}

                {/* Lottery Date */}
                <td className="px-3 py-4 text-xs font-semibold font-sans whitespace-nowrap">
                  {notice.lotteryDate ? (
                    <div className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full font-bold text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      <span>
                        {(() => {
                          const d = new Date(notice.lotteryDate);
                          return new Intl.DateTimeFormat("en-GB", {
                            timeZone: "Asia/Dhaka",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                            .format(d)
                            .replace(/\//g, "-");
                        })()}
                      </span>
                    </div>
                  ) : (
                    <span className="text-slate-400">N/A</span>
                  )}
                </td>

                {/* Actions */}
                <td className="px-3 py-4 text-right">
                  <div className="flex justify-end gap-2 items-center">
                    {/* Email Share Button */}
                    <EmailShareButton notice={notice} />

                    {/* Winner Selection Button for Pending Notices (LTM/Pending only, never OTM) */}
                    {(filter === "pending" ||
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
              <td colSpan={(filter === "all" || filter === "published" || filter === "live-otm") ? 9 : 8} className="px-3 py-16 text-center text-slate-400 font-semibold text-sm">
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
          onClick={() => {
            setQuickViewNotice(null);
            setIsSelectingWinners(false);
            setTempTableData(null);
          }}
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
                    const grpCount = getNoticeGroupCount(quickViewNotice.tableData, quickViewNotice.category);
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
                  {quickViewNotice.year && <span>Year: {quickViewNotice.year}</span>}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    Pub: {formatPublishDate(quickViewNotice)}
                  </span>
                  {quickViewNotice.lotteryDate && (
                    <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-extrabold uppercase text-[10px]">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Lottery: {(() => {
                        const d = new Date(quickViewNotice.lotteryDate);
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
                onClick={() => {
                  setQuickViewNotice(null);
                  setIsSelectingWinners(false);
                  setTempTableData(null);
                }}
                className="shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-600 w-8 h-8 rounded-xl flex items-center justify-center transition border-0 cursor-pointer active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-6 min-h-0">
              {isSelectingWinners && tempTableData ? (
                <div className="space-y-6">
                  <p className="text-xs text-amber-600 font-bold bg-amber-50 border border-amber-100 p-3.5 rounded-xl leading-relaxed">
                    🏆 বিজয়ী নির্বাচন করুন: নিচে টেবিলের <strong>WINNER LIST NAME</strong> কলামের ইনপুট বক্সে বিজয়ী ঠিকাদারের নাম টাইপ করুন। একাধিক বিজয়ী সিলেক্ট করতে পারেন। সেভ করলে ক্যাটাগরি স্বয়ংক্রিয়ভাবে Lottery Result এ আপডেট হবে।
                  </p>

                  {tempTableData.tables.map((table: any, tIdx: number) => {
                    const headerBg = table.headerBgColor || "#ccffff";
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
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row: string[], rIdx: number) => {
                                const isWinnerRow = winnerColIdx !== -1 && row[winnerColIdx] && row[winnerColIdx].trim() !== "";
                                return (
                                  <tr
                                    key={rIdx}
                                    className={isWinnerRow ? "bg-[#fffbeb] font-bold border-l-4 border-l-amber-500" : rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}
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
                                          className="px-3 py-2 border border-slate-200 text-slate-800"
                                        >
                                          {isWinnerCell ? (
                                            <div className="flex items-center gap-1.5 min-w-[180px]">
                                              <span className="text-base select-none">🏆</span>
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
                                                className="border border-slate-300 focus:border-amber-500 outline-none rounded-lg px-2.5 py-1 text-xs font-bold text-amber-800 bg-[#fffbeb] w-full"
                                              />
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
            <div className="px-3 py-4 border-t border-slate-100 flex justify-between items-center gap-3 shrink-0 bg-slate-50/60">
              {isSelectingWinners ? (
                <>
                  <span className="text-xs font-semibold text-amber-600 animate-pulse flex items-center gap-1.5">
                    ⚙ Winner Select Draw Mode Active...
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSelectingWinners(false);
                        setTempTableData(null);
                        setQuickViewNotice(null);
                      }}
                      className="bg-slate-500 hover:bg-slate-600 text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitWinnersLoading}
                      onClick={handleSaveWinners}
                      className="bg-emerald-600 hover:bg-emerald-700 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0 flex items-center gap-1.5"
                    >
                      {submitWinnersLoading ? "Saving..." : "Save Winners & Publish"}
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
                      onClick={() => {
                        setQuickViewNotice(null);
                        setIsSelectingWinners(false);
                        setTempTableData(null);
                      }}
                      className="bg-slate-500 hover:bg-slate-600 text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0"
                    >
                      Close
                    </button>

                    {quickViewNotice.type === "TABLE" && filter === "pending" && (
                      <button
                        type="button"
                        onClick={() => initWinnersMode(quickViewNotice)}
                        className="bg-amber-500 hover:bg-amber-600 !text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 border-0 cursor-pointer"
                      >
                        🏆 Manage Winners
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
            }
            #pdf-render-capture td {
              background-color: #ffffff !important;
              color: #000000 !important;
            }
            #pdf-render-capture tr.bg-\\[\\#fffbeb\\] {
              background-color: #fffbeb !important;
            }
            #pdf-render-capture tr.bg-slate-50 {
              background-color: #f8fafc !important;
            }
          `}} />
          {/* Header */}
          <div className="text-center pb-4 border-b-2 border-[#1b4332] space-y-1">
            <h1 className="text-2xl font-black text-slate-900 leading-tight">
              {quickViewNotice.title}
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
            const headerBg = table.headerBgColor || "#ccffff";
            const headers = table.headers || [];
            const rows = table.rows || [];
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

            return (
              <div key={tIdx} className="space-y-2.5">
                {table.officeName && (
                  <p className="text-sm font-bold text-slate-800 text-center">{table.officeName}</p>
                )}
                {table.subTitle && (
                  <p className="text-xs font-semibold text-slate-600 text-center -mt-1">{table.subTitle}</p>
                )}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: headerBg }} className="border-b border-slate-300">
                        {!hasSl && (
                          <th
                            style={{ backgroundColor: headerBg, color: getHeaderTextColorHex(headerBg) }}
                            className="px-3 py-2 text-left font-bold border-r border-slate-300 text-[10px] uppercase tracking-wide"
                          >
                            SL No
                          </th>
                        )}
                        {headers.map((h: string, i: number) => (
                          <th
                            key={i}
                            style={{ backgroundColor: headerBg, color: getHeaderTextColorHex(headerBg) }}
                            className="px-3 py-2 text-left font-bold border-r border-slate-300 text-[10px] uppercase tracking-wide"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {((quickViewNotice?.category === "LOTTERY_RESULT" || table.type === "LOTTERY_RESULT" || filter === "winners") && winnerColIdx !== -1 && (rows || []).some((r: any) => r[winnerColIdx] && r[winnerColIdx].trim() !== "")
                        ? (rows || []).filter((r: any) => r[winnerColIdx] && r[winnerColIdx].trim() !== "")
                        : rows
                      ).map((row: string[], rIdx: number) => {
                        const isWinnerRow = winnerColIdx !== -1 && row[winnerColIdx] && row[winnerColIdx].trim() !== "";
                        return (
                          <tr
                            key={rIdx}
                            className={isWinnerRow ? "bg-[#fffbeb] font-bold" : rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                          >
                            {!hasSl && (
                              <td
                                className="px-3 py-2 border-r border-b border-slate-300 text-slate-800 text-[11px] font-bold"
                              >
                                {rIdx + 1}
                              </td>
                            )}
                            {row.map((cell: string, cIdx: number) => {
                              const isWinnerCell = cIdx === winnerColIdx;
                              return (
                                <td
                                  key={cIdx}
                                  className="px-3 py-2 border-r border-b border-slate-300 text-slate-800 text-[11px]"
                                >
                                  {isWinnerCell && isWinnerRow && <span className="inline-block mr-1">🏆</span>}
                                  {formatCellValue(cell, headers[cIdx] || "")}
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
