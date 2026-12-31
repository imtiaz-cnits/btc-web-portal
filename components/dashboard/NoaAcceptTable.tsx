"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  NoaAcceptEditableFields,
  NoaAcceptRow,
  NoaAcceptSavedEntry,
  formatNoaAmount,
  formatThreeWordsPerLine,
  formatWordsPerLine,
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

function autoResizeTextarea(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.max(24, el.scrollHeight)}px`;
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
  const [flatpickrReady, setFlatpickrReady] = useState(false);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Keep latest rows and callbacks in refs for Flatpickr onChange closures
  const rowsByKeyRef = useRef<Record<string, NoaAcceptRow>>({});
  rowsByKeyRef.current = {};
  for (const r of rows) {
    rowsByKeyRef.current[r.rowKey] = r;
  }

  const triggerSaveRef = useRef<
    (
      row: NoaAcceptRow,
      overrideField?: { field: keyof NoaAcceptEditableFields; value: string },
    ) => Promise<void>
  >(async () => {});

  const onFieldChangeRef = useRef(onFieldChange);
  onFieldChangeRef.current = onFieldChange;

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
  triggerSaveRef.current = triggerSave;

  // Load project Flatpickr CDN once for NOA ACCEPT DATE & PG LAST DATE pickers
  useEffect(() => {
    if (typeof document === "undefined") return;

    if (!document.getElementById("flatpickr-css")) {
      const link = document.createElement("link");
      link.id = "flatpickr-css";
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css";
      document.head.appendChild(link);
    }

    const existingScript = document.getElementById(
      "flatpickr-js",
    ) as HTMLScriptElement | null;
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

  const rowsBindSignature = rows.map((r) => r.rowKey).join("|");

  // Bind Flatpickr (calendar + manual typing) strictly to NOA ACCEPT DATE & PG LAST DATE inputs
  useEffect(() => {
    const fp = (window as any).flatpickr;
    const container = tableContainerRef.current;
    if (!fp || !container) return;

    const boundElements: any[] = [];
    const dateInputs = container.querySelectorAll(".noa-flatpickr-date");

    dateInputs.forEach((el: any) => {
      if (el._flatpickr) {
        el._flatpickr.destroy();
      }
      fp(el, {
        dateFormat: "d.m.Y",
        allowInput: true,
        clickOpens: true,
        disableMobile: true,
        onChange: (_selectedDates: any, dateStr: string, instance: any) => {
          const targetEl = instance.element as HTMLInputElement;
          const rowKey = targetEl.getAttribute("data-noa-rowkey") || "";
          const field = targetEl.getAttribute("data-noa-field") as
            | "noaAcceptDate"
            | "pgLastDate"
            | null;
          const targetRow = rowsByKeyRef.current[rowKey];
          if (!targetRow || !field) return;

          onFieldChangeRef.current(targetRow, field, dateStr);
          void triggerSaveRef.current(targetRow, { field, value: dateStr });
        },
      });
      boundElements.push(el);
    });

    return () => {
      boundElements.forEach((el) => {
        if (el._flatpickr) {
          el._flatpickr.destroy();
        }
      });
    };
  }, [flatpickrReady, rowsBindSignature]);

  // Keep auto-expanding textareas sized accurately whenever entries update
  useEffect(() => {
    const container = tableContainerRef.current;
    if (!container) return;
    container
      .querySelectorAll<HTMLTextAreaElement>("textarea.noa-editable-textarea")
      .forEach((ta) => autoResizeTextarea(ta));
  }, [rowsBindSignature, entriesMap]);

  const handleInputChange = (
    row: NoaAcceptRow,
    field: keyof NoaAcceptEditableFields,
    value: string,
  ) => {
    onFieldChange(row, field, value);
    if (debounceTimersRef.current[row.rowKey]) {
      clearTimeout(debounceTimersRef.current[row.rowKey]);
    }
    // For date manual typing, defer sorting commit slightly longer so user finishes typing cleanly
    const delay = field === "pgLastDate" || field === "noaAcceptDate" ? 1100 : 650;
    debounceTimersRef.current[row.rowKey] = setTimeout(() => {
      void triggerSave(row, { field, value });
    }, delay);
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

  const handleMultiWordBlur = (
    row: NoaAcceptRow,
    field: "pgPaymentDateOk" | "sale",
    rawValue: string,
    el: HTMLTextAreaElement,
  ) => {
    const formatted = formatThreeWordsPerLine(rawValue);
    if (formatted !== rawValue) {
      onFieldChange(row, field, formatted);
      requestAnimationFrame(() => autoResizeTextarea(el));
    }
    void triggerSave(row, { field, value: formatted });
  };

  const handleMultiWordKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    row: NoaAcceptRow,
    field: "pgPaymentDateOk" | "sale",
  ) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const el = e.currentTarget;
      handleMultiWordBlur(row, field, el.value, el);
      el.blur();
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

      {/* Compact Single-Screen 16-Column Table (3px left/right padding; 6-word Brief Description; expanded Project Name, PG BANK NAME & Sale; dynamic 3-word Award Name) */}
      <div
        ref={tableContainerRef}
        className="px-[3px] py-1 overflow-x-auto max-h-[78vh] overflow-y-auto"
      >
        <table className="noa-accept-table w-full min-w-[1100px] border-collapse text-left text-[10.5px] xl:text-[11px] border border-slate-300">
          <thead className="sticky top-0 z-10 shadow-2xs">
            <tr className="bg-slate-100 text-slate-900 border-b-2 border-slate-400 leading-[1.2]">
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                SL
                <br />
                NO
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                TENDER
                <br />
                ID
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 min-w-[265px] xl:min-w-[295px]">
                BRIEF DESCRIPTION OF WORK
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                DEPARTMENT
                <br />
                NAME
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] min-w-[64px]">
                LOCATION
              </th>
              <th className="noa-th-project px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[82px] min-w-[78px] bg-amber-100/80">
                PROJECT
                <br />
                NAME
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                Opening
                <br />
                Date
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                APP Estimate
                <br />
                Cost TK.
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                Quoted
                <br />
                Estimate
                <br />
                Cost TK.
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                PG
                <br />
                SECURITY
                <br />
                AMOUNT
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                LOTTERY
                <br />
                DATE
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[76px] min-w-[74px] whitespace-nowrap">
                NOA
                <br />
                ACCEPT
                <br />
                DATE
              </th>
              <th className="noa-th-pglast px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[76px] min-w-[74px] whitespace-nowrap bg-emerald-50">
                PG LAST
                <br />
                DATE
              </th>
              <th className="px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[1%] whitespace-nowrap">
                NOTIFICATION OF
                <br />
                AWARD NAME
              </th>
              <th className="noa-th-white px-[3px] py-1.5 text-center font-extrabold uppercase tracking-tight border-r border-slate-300 w-[112px] min-w-[104px] whitespace-nowrap bg-white">
                PG BANK
                <br />
                NAME
              </th>
              <th className="noa-th-white px-[3px] py-1.5 text-center font-extrabold tracking-tight w-[112px] min-w-[104px] whitespace-nowrap bg-white">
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
                const pgBankName = saved?.pgPaymentDateOk ?? "";
                const sale = saved?.sale ?? "";
                const isRowSaving = Boolean(savingRowKeys[row.rowKey]);

                // Descending serial number (e.g. 10, 9, 8, 7... lowest at bottom)
                const displaySlNo = Math.max(1, totalFilteredCount - (startIndex + idx));

                // Alternating soft off-white and deeper light olive row tint (easy on the eyes)
                const rowTintClass =
                  idx % 2 === 0
                    ? "noa-row-even bg-[#f8f9f5] hover:bg-[#eef2e2]"
                    : "noa-row-odd bg-[#e3ecc9] hover:bg-[#d8e5b6]";

                return (
                  <tr
                    key={row.rowKey}
                    className={`border-b border-slate-300 text-slate-900 transition-colors ${rowTintClass}`}
                  >
                    {/* 1. SL NO (Descending: 10, 9, 8, 7...) */}
                    <td className="px-[3px] py-1 text-center font-bold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {displaySlNo}
                    </td>

                    {/* 2. TENDER ID */}
                    <td className="px-[3px] py-1 text-center font-extrabold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap text-slate-950">
                      {row.tenderId || "—"}
                    </td>

                    {/* 3. BRIEF DESCRIPTION OF WORK (10 words per line) */}
                    <td className="px-[3px] py-1 text-left font-medium leading-[1.25] border-r border-slate-300 align-middle min-w-[265px] xl:min-w-[295px]">
                      <div className="whitespace-pre-line break-words">
                        {row.briefDescription
                          ? formatWordsPerLine(row.briefDescription, 10)
                          : "—"}
                      </div>
                    </td>

                    {/* 4. DEPARTMENT NAME */}
                    <td className="px-[3px] py-1 text-center font-bold leading-[1.2] border-r border-slate-300 align-middle break-words">
                      {row.departmentName}
                    </td>

                    {/* 5. LOCATION */}
                    <td className="px-[3px] py-1 text-center font-semibold leading-[1.2] border-r border-slate-300 align-middle break-words">
                      {row.location}
                    </td>

                    {/* 6. PROJECT NAME (Compact Editable Field) */}
                    <td className="noa-td-project px-[3px] py-1 border-r border-slate-300 align-middle bg-[#fef0c7] w-[82px] min-w-[78px]">
                      <textarea
                        rows={1}
                        value={projectName}
                        onChange={(e) => {
                          handleInputChange(row, "projectName", e.target.value);
                          autoResizeTextarea(e.currentTarget);
                        }}
                        onBlur={(e) =>
                          handleInputBlur(row, "projectName", e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void triggerSave(row, {
                              field: "projectName",
                              value: e.currentTarget.value,
                            });
                            e.currentTarget.blur();
                          }
                        }}
                        ref={(el) => autoResizeTextarea(el)}
                        placeholder="Project Name"
                        aria-label={`Project Name for Tender ${row.tenderId}`}
                        className="noa-editable-textarea w-full bg-white/95 hover:bg-white focus:bg-white border border-amber-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1.5 py-0.5 text-center text-[10.5px] font-bold text-slate-900 leading-[1.25] outline-none transition resize-none overflow-hidden whitespace-pre-wrap break-words block"
                      />
                    </td>

                    {/* 7. Opening Date */}
                    <td className="px-[3px] py-1 text-center font-semibold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {row.openingDate}
                    </td>

                    {/* 8. APP Estimate Cost TK. (BD comma separator, no 0.00/.00) */}
                    <td className="px-[3px] py-1 text-right font-bold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {formatNoaAmount(row.appEstimateCost)}
                    </td>

                    {/* 9. Quoted Estimate Cost TK. (APP * 0.95, BD comma separator, no 0.00/.00) */}
                    <td className="px-[3px] py-1 text-right font-bold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {formatNoaAmount(row.quotedEstimateCost)}
                    </td>

                    {/* 10. PG SECURITY AMOUNT (Quoted * 0.05, BD comma separator, no 0.00/.00) */}
                    <td className="px-[3px] py-1 text-right font-extrabold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap text-slate-950">
                      {formatNoaAmount(row.pgSecurityAmount)}
                    </td>

                    {/* 11. LOTTERY DATE */}
                    <td className="px-[3px] py-1 text-center font-semibold border-r border-slate-300 tabular-nums align-middle whitespace-nowrap">
                      {row.lotteryDate}
                    </td>

                    {/* 12. NOA ACCEPT DATE (Calendar Picker + Manual Input) */}
                    <td className="px-[3px] py-1 border-r border-slate-300 align-middle">
                      <input
                        type="text"
                        data-noa-rowkey={row.rowKey}
                        data-noa-field="noaAcceptDate"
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
                        placeholder="DD.MM.YYYY"
                        aria-label={`NOA Accept Date for Tender ${row.tenderId}`}
                        className="noa-flatpickr-date noa-editable-input w-full bg-white/90 hover:bg-white focus:bg-white border border-slate-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-semibold text-slate-900 tabular-nums outline-none transition cursor-pointer"
                      />
                    </td>

                    {/* 13. PG LAST DATE (Calendar Picker + Manual Input; moves row to top sorted 11, 12, 13...) */}
                    <td className="px-[3px] py-1 border-r border-slate-300 align-middle">
                      <input
                        type="text"
                        data-noa-rowkey={row.rowKey}
                        data-noa-field="pgLastDate"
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
                        placeholder="DD.MM.YYYY"
                        aria-label={`PG Last Date for Tender ${row.tenderId}`}
                        className="noa-flatpickr-date noa-editable-input w-full bg-white hover:bg-white focus:bg-white border border-emerald-500 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1 py-0.5 text-center text-[10px] font-bold text-slate-900 tabular-nums outline-none transition cursor-pointer"
                      />
                    </td>

                    {/* 14. NOTIFICATION OF AWARD NAME (Dynamic width, centered, max 3 words per line) */}
                    <td className="px-[3px] py-1 text-center font-extrabold border-r border-slate-300 align-middle text-slate-950 leading-[1.25] w-[1%] whitespace-pre">
                      {formatThreeWordsPerLine(row.awardName)}
                    </td>

                    {/* 15. PG BANK NAME (Expanded multi-line input — max 3 words/line, fully visible) */}
                    <td className="noa-td-white px-[3px] py-1 border-r border-slate-300 align-middle bg-[#f9faf7] w-[112px] min-w-[104px]">
                      <textarea
                        rows={1}
                        value={pgBankName}
                        onChange={(e) => {
                          handleInputChange(row, "pgPaymentDateOk", e.target.value);
                          autoResizeTextarea(e.currentTarget);
                        }}
                        onBlur={(e) =>
                          handleMultiWordBlur(
                            row,
                            "pgPaymentDateOk",
                            e.target.value,
                            e.currentTarget,
                          )
                        }
                        onKeyDown={(e) =>
                          handleMultiWordKeyDown(e, row, "pgPaymentDateOk")
                        }
                        ref={(el) => autoResizeTextarea(el)}
                        placeholder="PG Bank Name"
                        aria-label={`PG Bank Name for Tender ${row.tenderId}`}
                        className="noa-editable-textarea w-full bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1.5 py-0.5 text-center text-[10.5px] font-bold text-slate-900 leading-[1.25] outline-none transition resize-none overflow-hidden whitespace-pre-wrap break-words block"
                      />
                    </td>

                    {/* 16. Sale (Expanded multi-line input — max 3 words/line, fully visible) */}
                    <td className="noa-td-white px-[3px] py-1 align-middle bg-[#f9faf7] w-[112px] min-w-[104px] relative">
                      <div className="flex items-center gap-0.5">
                        <textarea
                          rows={1}
                          value={sale}
                          onChange={(e) => {
                            handleInputChange(row, "sale", e.target.value);
                            autoResizeTextarea(e.currentTarget);
                          }}
                          onBlur={(e) =>
                            handleMultiWordBlur(
                              row,
                              "sale",
                              e.target.value,
                              e.currentTarget,
                            )
                          }
                          onKeyDown={(e) => handleMultiWordKeyDown(e, row, "sale")}
                          ref={(el) => autoResizeTextarea(el)}
                          placeholder="Sale Name"
                          aria-label={`Sale for Tender ${row.tenderId}`}
                          className="noa-editable-textarea w-full bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-300 focus:border-[var(--primary-color)] focus:ring-1 focus:ring-[var(--primary-color)] rounded px-1.5 py-0.5 text-center text-[10.5px] font-bold text-slate-900 leading-[1.25] outline-none transition resize-none overflow-hidden whitespace-pre-wrap break-words block"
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
                  No yellow-highlighted winner rows found for NOA Accept.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
