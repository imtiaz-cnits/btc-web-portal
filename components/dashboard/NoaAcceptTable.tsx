"use client";

import React, { useRef, useState } from "react";
import {
  NoaAcceptEditableFields,
  NoaAcceptRow,
  NoaAcceptSavedEntry,
  formatNoaAmount,
} from "@/lib/noaAcceptHelpers";
import { CheckCircle2, Loader2, AlertCircle, Trophy } from "lucide-react";

interface NoaAcceptTableProps {
  rows: NoaAcceptRow[];
  startIndex: number;
  heading: string;
  totalFilteredCount: number;
  entriesMap: Record<string, NoaAcceptSavedEntry>;
  onFieldChange: (
    row: NoaAcceptRow,
    field: keyof NoaAcceptEditableFields,
    value: string,
  ) => void;
  onSaveRow: (
    row: NoaAcceptRow,
    overrideField?: { field: keyof NoaAcceptEditableFields; value: string },
  ) => Promise<void>;
  saveStatus: "idle" | "saving" | "saved" | "error";
  saveError?: string;
}

export default function NoaAcceptTable({
  rows,
  startIndex,
  heading,
  totalFilteredCount,
  entriesMap,
  onFieldChange,
  onSaveRow,
  saveStatus,
  saveError,
}: NoaAcceptTableProps) {
  const debounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [savingRowKeys, setSavingRowKeys] = useState<Record<string, boolean>>({});

  const triggerSave = async (
    row: NoaAcceptRow,
    overrideField?: { field: keyof NoaAcceptEditableFields; value: string },
  ) => {
    if (debounceTimersRef.current[row.rowKey]) {
      clearTimeout(debounceTimersRef.current[row.rowKey]);
      delete debounceTimersRef.current[row.rowKey];
    }
    setSavingRowKeys((prev) => ({ ...prev, [row.rowKey]: true }));
    try {
      await onSaveRow(row, overrideField);
    } finally {
      setSavingRowKeys((prev) => {
        const next = { ...prev };
        delete next[row.rowKey];
        return next;
      });
    }
  };

  const handleInputChange = (
    row: NoaAcceptRow,
    field: keyof NoaAcceptEditableFields,
    value: string,
  ) => {
    onFieldChange(row, field, value);
    if (debounceTimersRef.current[row.rowKey]) {
      clearTimeout(debounceTimersRef.current[row.rowKey]);
    }
    debounceTimersRef.current[row.rowKey] = setTimeout(() => {
      void triggerSave(row, { field, value });
    }, 650);
  };

  const handleInputBlur = (
    row: NoaAcceptRow,
    field: keyof NoaAcceptEditableFields,
    value: string,
  ) => {
    void triggerSave(row, { field, value });
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    row: NoaAcceptRow,
    field: keyof NoaAcceptEditableFields,
    value: string,
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void triggerSave(row, { field, value });
      (e.currentTarget as HTMLInputElement).blur();
    }
  };

  return (
    <div className="noa-accept-section bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Dynamic Fiscal Year Banner matching NOA Accept sheet */}
      <div className="noa-accept-banner bg-[#fde2cc] border-b border-slate-300 px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="hidden sm:flex items-center gap-2 min-w-[110px]">
          <span className="noa-accept-pill inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 bg-white/90 border border-amber-300/90 px-2.5 py-0.5 rounded-lg">
            <Trophy className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Total: {totalFilteredCount}</span>
          </span>
        </div>

        <h2 className="noa-accept-title text-sm sm:text-base font-extrabold text-slate-900 tracking-wide uppercase text-center leading-tight">
          {heading}
        </h2>

        <div className="flex items-center justify-end gap-2 min-w-[110px]">
          <span className="noa-accept-pill sm:hidden inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 bg-white/90 border border-amber-300/90 px-2 py-0.5 rounded-md">
            Total: {totalFilteredCount}
          </span>
          {saveStatus === "saving" && (
            <span className="noa-accept-pill inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 bg-white/95 border border-amber-300 px-2 py-0.5 rounded-lg">
              <Loader2 className="w-3 h-3 animate-spin" />
              Saving...
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="noa-accept-pill inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-white/95 border border-emerald-300 px-2 py-0.5 rounded-lg">
              <CheckCircle2 className="w-3 h-3" />
              Saved
            </span>
          )}
          {saveStatus === "error" && (
            <span
              className="noa-accept-pill inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-white/95 border border-red-300 px-2 py-0.5 rounded-lg"
              title={saveError || "Failed to save"}
            >
              <AlertCircle className="w-3 h-3" />
              Save Failed
            </span>
          )}
        </div>
      </div>

      {/* Compact Single-Screen 16-Column Table (3px left/right padding; scrolls gracefully only on narrow screens) */}
      <div className="px-[3px] py-1 overflow-x-auto max-h-[75vh] overflow-y-auto">
        <table className="noa-accept-table w-full min-w-[980px] border-collapse text-left text-[10.5px] xl:text-[11px] border border-slate-300">
          <thead className="sticky top-0 z-10 shadow-2xs">
            <tr className="bg-slate-100 text-slate-900 border-b-2 border-slate-400 leading-[1.2]">
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[26px] whitespace-nowrap">
                SL
                <br />
                NO
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[50px] whitespace-nowrap">
                TENDER
                <br />
                ID
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 min-w-[130px] max-w-[205px]">
                BRIEF DESCRIPTION OF WORK
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[64px]">
                DEPARTMENT
                <br />
                NAME
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[68px]">
                LOCATION
              </th>
              <th className="noa-th-project px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[64px] bg-amber-100/80">
                PROJECT
                <br />
                NAME
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold tracking-tight border-r border-slate-300 w-[58px] whitespace-nowrap">
                Opening
                <br />
                Date
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold tracking-tight border-r border-slate-300 w-[70px] whitespace-nowrap">
                APP Estimate
                <br />
                Cost TK.
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold tracking-tight border-r border-slate-300 w-[70px] whitespace-nowrap">
                Quoted
                <br />
                Estimate
                <br />
                Cost TK.
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[62px] whitespace-nowrap">
                PG
                <br />
                SECURITY
                <br />
                AMOUNT
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[58px] whitespace-nowrap">
                LOTTERY
                <br />
                DATE
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[66px] whitespace-nowrap">
                NOA
                <br />
                ACCEPT
                <br />
                DATE
              </th>
              <th className="noa-th-pglast px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[66px] whitespace-nowrap bg-emerald-50">
                PG LAST
                <br />
                DATE
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 min-w-[82px] max-w-[116px] whitespace-nowrap">
                NOTIFICATION OF
                <br />
                AWARD NAME
              </th>
              <th className="noa-th-white px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[66px] whitespace-nowrap bg-white">
                PG
                <br />
                PAYMENT
                <br />
                DATE OK
              </th>
              <th className="noa-th-white px-[3px] py-1.5 text-center font-extrabold tracking-tight w-[52px] whitespace-nowrap bg-white">
                Sale
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.length > 0 ? (
              rows.map((row, idx) => {
                const saved = entriesMap[row.rowKey];
                const projectName = saved?.projectName ?? "";
                const noaAcceptDate = saved?.noaAcceptDate ?? "";
                const pgLastDate = saved?.pgLastDate ?? "";
                const pgPaymentDateOk = saved?.pgPaymentDateOk ?? "";
                const sale = saved?.sale ?? "";
                const isRowSaving = Boolean(savingRowKeys[row.rowKey]);

                const rowTintClass =
                  idx % 2 === 0
                    ? "noa-row-even bg-[#cfe2a7]/85 hover:bg-[#c5dc95]/95"
                    : "noa-row-odd bg-[#d8e8b8]/85 hover:bg-[#c5dc95]/95";

                return (
                  <tr
                    key={row.rowKey}
                    className={`border-b border-slate-300 text-slate-900 transition-colors ${rowTintClass}`}
                  >
                    {/* 1. SL NO */}
                    <td className="px-[3px] py-1 text-center font-bold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {startIndex + idx + 1}
                    </td>

                    {/* 2. TENDER ID */}
                    <td className="px-[3px] py-1 text-center font-extrabold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap text-slate-950">
                      {row.tenderId || "—"}
                    </td>

                    {/* 3. BRIEF DESCRIPTION OF WORK */}
                    <td className="px-[3px] py-1 text-left font-medium leading-[1.25] border-r border-slate-300 align-middle break-words">
                      {row.briefDescription || "—"}
                    </td>

                    {/* 4. DEPARTMENT NAME */}
                    <td className="px-[3px] py-1 text-center font-bold leading-[1.2] border-r border-slate-300 align-middle break-words">
                      {row.departmentName}
                    </td>

                    {/* 5. LOCATION */}
                    <td className="px-[3px] py-1 text-center font-semibold leading-[1.2] border-r border-slate-300 align-middle break-words">
                      {row.location}
                    </td>

                    {/* 6. PROJECT NAME (Editable Input Field) */}
                    <td className="noa-td-project px-[3px] py-1 border-r border-slate-300 align-middle bg-[#fef0c7]">
                      <input
                        type="text"
                        value={projectName}
                        onChange={(e) =>
                          handleInputChange(row, "projectName", e.target.value)
                        }
                        onBlur={(e) =>
                          handleInputBlur(row, "projectName", e.target.value)
                        }
                        onKeyDown={(e) =>
                          handleKeyDown(e, row, "projectName", e.currentTarget.value)
                        }
                        placeholder="Project"
                        aria-label={`Project Name for Tender ${row.tenderId}`}
                        className="noa-editable-input w-full bg-white/95 hover:bg-white focus:bg-white border border-amber-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-bold text-slate-900 outline-none transition"
                      />
                    </td>

                    {/* 7. Opening Date */}
                    <td className="px-[3px] py-1 text-center font-semibold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {row.openingDate}
                    </td>

                    {/* 8. APP Estimate Cost TK. (BD comma separator) */}
                    <td className="px-[3px] py-1 text-right font-bold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {formatNoaAmount(row.appEstimateCost)}
                    </td>

                    {/* 9. Quoted Estimate Cost TK. (APP * 0.95, BD comma separator) */}
                    <td className="px-[3px] py-1 text-right font-bold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {formatNoaAmount(row.quotedEstimateCost)}
                    </td>

                    {/* 10. PG SECURITY AMOUNT (Quoted * 0.05, BD comma separator) */}
                    <td className="px-[3px] py-1 text-right font-extrabold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap text-slate-950">
                      {formatNoaAmount(row.pgSecurityAmount)}
                    </td>

                    {/* 11. LOTTERY DATE */}
                    <td className="px-[3px] py-1 text-center font-semibold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {row.lotteryDate}
                    </td>

                    {/* 12. NOA ACCEPT DATE (Editable Input Field) */}
                    <td className="px-[3px] py-1 border-r border-slate-300 align-middle">
                      <input
                        type="text"
                        value={noaAcceptDate}
                        onChange={(e) =>
                          handleInputChange(row, "noaAcceptDate", e.target.value)
                        }
                        onBlur={(e) =>
                          handleInputBlur(row, "noaAcceptDate", e.target.value)
                        }
                        onKeyDown={(e) =>
                          handleKeyDown(e, row, "noaAcceptDate", e.currentTarget.value)
                        }
                        placeholder="DD.MM.YY"
                        aria-label={`NOA Accept Date for Tender ${row.tenderId}`}
                        className="noa-editable-input w-full bg-white/85 hover:bg-white focus:bg-white border border-slate-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-semibold text-slate-900 tabular-nums outline-none transition"
                      />
                    </td>

                    {/* 13. PG LAST DATE (Editable Input Field) */}
                    <td className="px-[3px] py-1 border-r border-slate-300 align-middle">
                      <input
                        type="text"
                        value={pgLastDate}
                        onChange={(e) =>
                          handleInputChange(row, "pgLastDate", e.target.value)
                        }
                        onBlur={(e) =>
                          handleInputBlur(row, "pgLastDate", e.target.value)
                        }
                        onKeyDown={(e) =>
                          handleKeyDown(e, row, "pgLastDate", e.currentTarget.value)
                        }
                        placeholder="DD.MM.YY"
                        aria-label={`PG Last Date for Tender ${row.tenderId}`}
                        className="noa-editable-input w-full bg-white/95 hover:bg-white focus:bg-white border border-emerald-500 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-bold text-slate-900 tabular-nums outline-none transition"
                      />
                    </td>

                    {/* 14. NOTIFICATION OF AWARD NAME */}
                    <td className="px-[3px] py-1 text-left font-extrabold border-r border-slate-300 align-middle text-slate-950 leading-[1.2] break-words">
                      {row.awardName}
                    </td>

                    {/* 15. PG PAYMENT DATE OK (Editable Input Field — White cell) */}
                    <td className="noa-td-white px-[3px] py-1 border-r border-slate-300 align-middle bg-white">
                      <input
                        type="text"
                        value={pgPaymentDateOk}
                        onChange={(e) =>
                          handleInputChange(row, "pgPaymentDateOk", e.target.value)
                        }
                        onBlur={(e) =>
                          handleInputBlur(row, "pgPaymentDateOk", e.target.value)
                        }
                        onKeyDown={(e) =>
                          handleKeyDown(e, row, "pgPaymentDateOk", e.currentTarget.value)
                        }
                        placeholder="DD.MM.YY"
                        aria-label={`PG Payment Date OK for Tender ${row.tenderId}`}
                        className="noa-editable-input w-full bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-bold text-slate-900 tabular-nums outline-none transition"
                      />
                    </td>

                    {/* 16. Sale (Editable Input Field — White cell) */}
                    <td className="noa-td-white px-[3px] py-1 align-middle bg-white relative">
                      <div className="flex items-center gap-0.5">
                        <input
                          type="text"
                          value={sale}
                          onChange={(e) =>
                            handleInputChange(row, "sale", e.target.value)
                          }
                          onBlur={(e) =>
                            handleInputBlur(row, "sale", e.target.value)
                          }
                          onKeyDown={(e) =>
                            handleKeyDown(e, row, "sale", e.currentTarget.value)
                          }
                          placeholder="Sale"
                          aria-label={`Sale for Tender ${row.tenderId}`}
                          className="noa-editable-input w-full bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-bold text-slate-900 outline-none transition"
                        />
                        {isRowSaving && (
                          <Loader2 className="w-2.5 h-2.5 text-emerald-600 animate-spin shrink-0" />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={16}
                  className="noa-empty-cell px-4 py-12 text-center text-slate-700 font-semibold text-sm bg-white"
                >
                  No matching winner rows found for NOA Accept.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
