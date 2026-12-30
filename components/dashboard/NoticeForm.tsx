"use client";

import React, { useState, useEffect, useRef } from "react";
import ReactDOM from "react-dom";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { isStaffRole } from "@/lib/rbacConfig";
import {
  createNotice,
  updateNotice,
  getNoticeCountsByTitle,
} from "@/app/actions/notices";
import { sanitizeBijoyDeep, autoConvertBijoy } from "@/lib/bijoyToUnicode";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";
import { getFiscalYearOptions, normalizeFiscalYear } from "@/lib/date";
import {
  DEFAULT_LIGHT_LTM_HEADER_BG,
  DEFAULT_LIGHT_OTM_HEADER_BG,
  LIGHT_HEADER_BG_PRESETS,
  LIGHT_CELL_BG_PRESETS,
  WINNER_ROW_BG_PRESETS,
  softenTableColor,
  stripPointZeroZero,
  stripAmountDecimals,
} from "@/lib/tableColors";
import ExcelImportModal from "@/components/dashboard/ExcelImportModal";
import CategoryExcelImportModal from "@/components/dashboard/CategoryExcelImport/CategoryExcelImportModal";
import { adaptCategoryImportToNoticeForm } from "@/lib/categoryExcelImport/adapter";
import { CategoryNoticeImportData } from "@/lib/categoryExcelImport/types";
import { parseClipboardText, ParsedSheetData } from "@/lib/tableEngine/excelParser";
import {
  parseNoticeTableData,
  serializeNoticeTableData,
  tableSpecToRowsArray,
  rowsArrayToTableSpec,
} from "@/lib/tableEngine/normalizer";
import { NoticeTableDataV3 } from "@/lib/tableEngine/types";
import {
  Plus,
  Trash2,
  FileUp,
  Table as TableIcon,
  FileText as FileTextIcon,
  ArrowLeft,
  Loader2,
  Calendar,
  Building2,
  AlertCircle,
  Info,
  CreditCard,
  ChevronDown,
  Check,
  ToggleLeft,
  Eye,
  Sliders,
  Clock,
  FileSpreadsheet,
  Pencil,
  X,
} from "lucide-react";

interface NoticeFormProps {
  notice?: any; // If provided, we are in EDIT mode
}

interface TableSpec {
  id: string;
  type: string;
  officeName?: string;
  subTitle?: string;
  workLocation?: string;
  noticeDateBlock?: string;
  lastDateBlock?: string;
  lotteryDateBlock?: string;
  payOrderTo?: string;
  moreInfo?: string;
  bottomWarning?: string;
  headers: string[];
  rows: any[];
  columnColors?: string[];
  winnerRowColors?: string[];
  headerBgColor?: string;
  extra?: Record<string, any>;
}

// ----------------------------------------------------
// Work Location Suggestions
// ----------------------------------------------------
const LOCATION_SUGGESTIONS = [
  "Pabna Sadar, Pabna",
  "Sujanagar, Pabna",
  "Ishwardi, Pabna",
  "Bera, Pabna",
  "Bhangura, Pabna",
  "Chatmohar, Pabna",
  "Faridpur, Pabna",
  "Atgharia, Pabna",
  "Santhia, Pabna",
];

function LocationAutocompleteInput({
  value,
  onChange,
  className,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [dropdownSearch, setDropdownSearch] = useState("");
  const triggerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load from localStorage on mount and when changed
  useEffect(() => {
    const saved = localStorage.getItem("btc_notice_location_options");
    let initialOptions = LOCATION_SUGGESTIONS;
    if (saved) {
      try {
        initialOptions = JSON.parse(saved);
      } catch (e) { }
    }
    setLocationOptions(initialOptions);
    if (open) {
      setDropdownSearch("");
    }
  }, [open]);

  const filtered = dropdownSearch.trim()
    ? locationOptions.filter((s) =>
      s.toLowerCase().includes(dropdownSearch.toLowerCase()),
    )
    : locationOptions;

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setDropdownStyle({
      position: "fixed",
      top: rect.bottom + 2,
      left: rect.left,
      width: Math.max(rect.width, 240),
      zIndex: 99999,
    });
  };

  useEffect(() => {
    if (open) {
      updatePosition();
      const handleResize = () => updatePosition();
      const handleClickOutside = (e: MouseEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(e.target as Node)
        ) {
          const portalDropdown = document.querySelector(
            ".portal-location-dropdown",
          );
          if (portalDropdown && portalDropdown.contains(e.target as Node)) {
            return;
          }
          setOpen(false);
        }
      };
      window.addEventListener("resize", handleResize);
      window.addEventListener("scroll", handleResize, true);
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("scroll", handleResize, true);
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [open]);

  const handleAddOption = (optVal: string) => {
    const trimmed = optVal.trim();
    if (!trimmed) return;
    let updated = locationOptions;
    if (!locationOptions.includes(trimmed)) {
      updated = [trimmed, ...locationOptions];
      setLocationOptions(updated);
      localStorage.setItem(
        "btc_notice_location_options",
        JSON.stringify(updated),
      );
    }
    onChange(trimmed);
  };

  const handleDeleteOption = (e: React.MouseEvent, optVal: string) => {
    e.stopPropagation();
    const updated = locationOptions.filter((o) => o !== optVal);
    setLocationOptions(updated);
    localStorage.setItem(
      "btc_notice_location_options",
      JSON.stringify(updated),
    );
  };

  const dropdown = open ? (
    <div
      style={dropdownStyle}
      className="portal-location-dropdown bg-white border border-slate-200 rounded-xl shadow-2xl max-h-64 overflow-y-auto text-[11px] z-[99999] p-1 divide-y divide-slate-100 flex flex-col animate-scale-in"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="p-2 bg-slate-50 flex gap-1.5 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="text"
          autoFocus
          value={dropdownSearch}
          onChange={(e) => {
            setDropdownSearch(e.target.value);
            setHighlighted(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlighted((h) => Math.min(h + 1, filtered.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlighted((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (highlighted >= 0 && filtered[highlighted]) {
                onChange(filtered[highlighted]);
                setOpen(false);
                setHighlighted(-1);
              } else if (dropdownSearch.trim()) {
                handleAddOption(dropdownSearch.trim());
                setOpen(false);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Type to search or add location..."
          className="flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-[11px] outline-none text-slate-800 focus:border-green-600 focus:ring-1 focus:ring-green-500 font-semibold"
        />
        <button
          type="button"
          onClick={() => {
            if (dropdownSearch.trim()) {
              handleAddOption(dropdownSearch.trim());
              setOpen(false);
            }
          }}
          className="bg-green-600 hover:bg-green-700 text-white font-extrabold px-2 py-1 rounded text-[11px] transition border-0 cursor-pointer active:scale-95 whitespace-nowrap shrink-0 flex items-center justify-center h-full"
        >
          Add
        </button>
      </div>

      <div className="overflow-y-auto max-h-40 flex-1">
        {filtered.map((s, i) => (
          <div
            key={s}
            onClick={() => {
              onChange(s);
              setOpen(false);
              setHighlighted(-1);
            }}
            className={`px-3 py-1.5 cursor-pointer font-semibold transition-colors flex items-center justify-between group rounded ${i === highlighted
              ? "bg-green-50 text-green-700 font-bold"
              : "hover:bg-green-50 hover:text-green-700 text-slate-700"
              }`}
          >
            <span className="truncate">{s}</span>
            <button
              type="button"
              onClick={(e) => handleDeleteOption(e, s)}
              className="text-slate-400 hover:text-red-650 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-red-50"
              title="Delete Option"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="px-3 py-3 text-slate-400 font-semibold italic text-center">
            No matching locations. Type above and click Add!
          </div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        ref={triggerRef}
        onClick={() => {
          setOpen(!open);
          setHighlighted(-1);
        }}
        className="w-full min-h-[18px] bg-white dark:bg-[#0f172a] text-slate-800 dark:text-white text-[10px] font-semibold px-1 py-0.6 rounded cursor-pointer transition-colors flex justify-between items-center select-none"
      >
        <span className="truncate flex-1 text-left">
          {value || placeholder || "Select location..."}
        </span>
        <ChevronDown className="w-3 h-3 text-slate-400 shrink-0 ml-1" />
      </div>
      {typeof document !== "undefined" &&
        ReactDOM.createPortal(dropdown, document.body)}
    </div>
  );
}

// ----------------------------------------------------
// 1. Sleek Reusable Custom Dropdown Component
// ----------------------------------------------------
function CustomSelect({
  label,
  value,
  onChange,
  options,
  isOpen,
  onToggle,
}: {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  useEffect(() => {
    if (isOpen) {
      const handleClose = () => onToggle();
      window.addEventListener("click", handleClose);
      return () => window.removeEventListener("click", handleClose);
    }
  }, [isOpen, onToggle]);

  const activeOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div className="space-y-1 relative min-w-0" onClick={(e) => e.stopPropagation()}>
      {label && (
        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block truncate">
          {label}
        </label>
      )}
      <div
        onClick={onToggle}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] hover:border-slate-300 transition cursor-pointer flex justify-between items-center gap-2 shadow-xs min-h-[38px]"
      >
        <span className="truncate">{activeOption.label}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </div>

      {isOpen && (
        <div className="absolute top-[100%] left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-slate-50 max-h-[250px] overflow-y-auto animate-scale-in">
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                onToggle();
              }}
              className={`px-3 py-2.5 text-xs font-semibold hover:bg-green-50 hover:text-green-700 transition cursor-pointer flex items-center justify-between ${value === opt.value
                ? "bg-green-50/50 text-green-700 font-bold"
                : "text-slate-600"
                }`}
            >
              <span>{opt.label}</span>
              {value === opt.value && (
                <Check className="w-3.5 h-3.5 text-green-600" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 1.5. Dynamic Category Header Map and Migration Helpers
// ----------------------------------------------------
const HEADERS_MAP: Record<string, string[]> = {
  LTM: [
    "Tender ID",
    "Brief Description of Works",
    "Work Location",
    "Type of Method",
    "Estimate Cost Tk.",
    "Bank Credit",
    "(BD) Tender Security",
    "Document Price. Tk",
    "Schedule & BD Last Selling Date",
  ],
  LOTTERY_PENDING: [
    "Tender ID",
    "Brief Description of Works",
    "Work Location",
    "Type of Method",
    "Estimate Cost Tk.",
    "Bank Credit",
    "(BD) Tender Security",
    "Document Price. Tk",
    "Schedule & BD Last Selling Date",
  ],
  LOTTERY_RESULT: [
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
  ],
  OTM: [
    "Tender ID",
    "Brief Description of Works",
    "Work Location",
    "Type of Method",
    "APP Estimate Cost Tk.",
    "Bank Credit",
    "TURN OVER 05 Years",
    "Similar Work 05 Years",
    "(BD) Tender Security",
    "Document Price. Tk",
    "Schedule & BD Last Selling Date",
  ],
};

function migrateTableRows(
  oldHeaders: string[],
  oldRows: string[][],
  newHeaders: string[],
  newCategory: string,
): string[][] {
  if (!Array.isArray(oldRows)) return [];
  return oldRows.map((row, rowIndex) => {
    if (!Array.isArray(row)) return [];
    return newHeaders.map((newHdr, newColIdx) => {
      // 1. SL.NO auto-calculated
      if (newHdr.toUpperCase().replace(/\./g, "") === "SLNO") {
        return (rowIndex + 1).toString();
      }

      // 2. Type of Method updated automatically based on category
      if (
        newHdr.toLowerCase().includes("method") ||
        newHdr.toLowerCase().includes("matho")
      ) {
        if (newCategory === "OTM") return "OTM";
        if (newCategory === "LTM") return "LTM";
        if (newCategory === "LOTTERY_PENDING") return "Lottery Pending";
        if (newCategory === "LOTTERY_RESULT") return "Lottery Result";
        return newCategory;
      }

      // 3. Match from existing headers using normalized strings
      const normalizedNewHdr = newHdr
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/\./g, "");
      const isNewSellingCol =
        normalizedNewHdr.includes("selling") ||
        normalizedNewHdr.includes("lastdate") ||
        normalizedNewHdr.includes("schedule");
      const matchedIdx = oldHeaders.findIndex((oldHdr) => {
        if (!oldHdr) return false;
        const normalizedOld = oldHdr
          .toLowerCase()
          .replace(/\s+/g, "")
          .replace(/\./g, "");
        if (
          isNewSellingCol &&
          (normalizedOld.includes("selling") ||
            normalizedOld.includes("lastdate") ||
            normalizedOld.includes("schedule"))
        ) {
          return true;
        }
        return (
          normalizedOld === normalizedNewHdr ||
          normalizedOld.includes(normalizedNewHdr) ||
          normalizedNewHdr.includes(normalizedOld)
        );
      });

      if (matchedIdx !== -1 && row[matchedIdx] !== undefined) {
        return row[matchedIdx];
      }

      // 4. Default: empty string
      return "";
    });
  });
}

// ----------------------------------------------------
// 1.8. Currency input parsing and formatting helper
// ----------------------------------------------------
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

const isWholeTakaOnlyColumn = (hdr: string) => {
  if (!hdr) return false;
  const lower = hdr.toLowerCase();
  return (
    lower.includes("estimate") ||
    lower.includes("app cost") ||
    lower.includes("appcost") ||
    lower.includes("tender security") ||
    lower.includes("security") ||
    lower.includes("document price") ||
    lower.includes("doc fee") ||
    lower.includes("doc price") ||
    lower.includes("fees") ||
    lower.includes("price")
  );
};

const formatInputCurrency = (value: string, allowDecimalTyping = false) => {
  if (!value) return "";
  // Preserve text-unit currency entries (e.g. "12.5 Lac", "2.5 Cr") while stripping trailing .00
  if (/(?:lac|cr|crore|lakh|লাখ|কোটি)/i.test(value)) {
    return stripPointZeroZero(value);
  }
  // Preserve non-numeric text (e.g. "N/A") or in-progress unit typing (e.g. "12.5 L")
  if (/[a-zA-Z\u0980-\u09FF]/.test(value)) {
    return allowDecimalTyping ? stripPointZeroZero(value) : stripAmountDecimals(value);
  }
  if (!/\d/.test(value)) return value;
  let clean = value.replace(/,/g, "");
  const parts = clean.split(".");
  if (parts.length > 2) {
    clean = parts[0] + "." + parts.slice(1).join("");
  }
  const integerPart = parts[0].replace(/\D/g, "");
  let formatted = integerPart
    ? parseInt(integerPart, 10).toLocaleString("en-IN")
    : "";
  if (allowDecimalTyping && parts.length > 1) {
    const decimalPart = parts[1].replace(/\D/g, "");
    if (/^0{2,}$/.test(decimalPart)) {
      return formatted;
    }
    formatted += "." + decimalPart;
  }
  return formatted;
};

const getLastDateColIdx = (headers: string[]) => {
  if (!Array.isArray(headers)) return -1;
  return headers.findIndex((h) => {
    const lower = (h || "").toLowerCase();
    if (lower.includes("price") || lower.includes("fee") || lower.includes("cost") || lower.includes("security")) {
      return false;
    }
    return (
      lower.includes("selling") ||
      lower.includes("last date & time") ||
      lower.includes("schedule")
    );
  });
};

const DEFAULT_SUBMISSION_TIME = "05:00 PM";

const getCurrentDhakaTime12h = (): string => DEFAULT_SUBMISSION_TIME;

const getFormattedSubTitle = (sub: string, cat: string): string => {
  let cleaned = (sub || "")
    .replace(/\s*\(OTM\s+Method\)/gi, "")
    .replace(/\s*\(LTM\s+Method\)/gi, "")
    .trim();
  if (cat === "OTM") {
    return cleaned ? `${cleaned} (OTM Method)` : " (OTM Method)".trim();
  }
  if (cat === "LTM") {
    return cleaned ? `${cleaned} (LTM Method)` : " (LTM Method)".trim();
  }
  return cleaned;
};

const getColumnMinWidth = (hdr: string): string => {
  const lower = (hdr || "").toLowerCase().trim();
  if (
    lower === "sl.no" ||
    lower === "sl no" ||
    lower === "sl. no" ||
    lower === "sl"
  )
    return "30px";
  if (lower.includes("tender id") || lower.includes("tenderid")) return "65px";
  if (lower.includes("description")) return "130px";
  if (lower.includes("location") || lower.includes("work location"))
    return "80px";
  if (lower.includes("method") || lower.includes("mathod")) return "55px";
  if (
    lower.includes("estimate cost") ||
    lower.includes("estimate") ||
    lower.includes("appcost")
  )
    return "75px";
  if (
    lower.includes("credit line") ||
    lower.includes("credit") ||
    lower.includes("solvency")
  )
    return "75px";
  if (lower.includes("turn over") || lower.includes("turnover")) return "75px";
  if (lower.includes("similar work") || lower.includes("similar"))
    return "75px";
  if (lower.includes("security")) return "75px";
  if (
    lower.includes("price") ||
    lower.includes("fees") ||
    lower.includes("fee")
  )
    return "60px";
  if (
    lower.includes("selling") ||
    lower.includes("date") ||
    lower.includes("time") ||
    lower.includes("schedule")
  )
    return "105px";
  if (lower.includes("winner")) return "160px";
  return "75px";
};

const DEFAULT_TITLE_OPTIONS = [
  "গণপূর্ত বিভাগ, পাবনা। (PWD)",
  "স্থানীয় সরকার প্রকৌশল অধিদপ্তর, পাবনা। (LGED)",
  "সড়ক ও জনপথ বিভাগ, পাবনা। (RHD)",
  "বাংলাদেশ কৃষি উন্নয়ন কর্পোরেশন, পাবনা। (BADC)",
  "পানি উন্নয়ন বোর্ড, পাবনা। (BWDB)",
  "পাবনা পৌরসভা, পাবনা",
  "শিক্ষা প্রকৌশল অধিদপ্তর, পাবনা। (EED)",
  "স্বাস্থ্য প্রকৌশল অধিদপ্তর, পাবনা। (HED)",
  "জনস্বাস্থ্য প্রকৌশল অধিদপ্তর, পাবনা। (DPHE)",
];

const DEFAULT_SUBTITLE_OPTIONS = [
  "Public Works Department, Pabna (PWD)",
  "Local Government Engineering Department, Pabna (LGED)",
  "Roads and Highways Department, Pabna (RHD)",
  "Bangladesh Agricultural Development Corporation, Pabna (BADC)",
  "Bangladesh Water Development Board, Pabna (BWDB)",
  "Pabna Pourashava, Pabna",
  "Education Engineering Department, Pabna (EED)",
  "Health Engineering Department, Pabna (HED)",
  "Department of Public Health Engineering, Pabna (DPHE)",
];

const TITLE_TO_SUBTITLE_MAP: Record<string, string> = {
  "গণপূর্ত বিভাগ, পাবনা। (PWD)": "Public Works Department, Pabna (PWD)",
  "স্থানীয় সরকার প্রকৌশল অধিদপ্তর, পাবনা। (LGED)":
    "Local Government Engineering Department, Pabna (LGED)",
  "স্থানীয় সরকার প্রকৌশল অধিদপ্তর, পাবনা। (LGED)":
    "Local Government Engineering Department, Pabna (LGED)",
  "সড়ক ও জনপথ বিভাগ, পাবনা। (RHD)":
    "Roads and Highways Department, Pabna (RHD)",
  "সড়ক ও জনপথ বিভাগ, পাবনা। (RHD)":
    "Roads and Highways Department, Pabna (RHD)",
  "বাংলাদেশ কৃষি উন্নয়ন কর্পোরেশন, পাবনা। (BADC)":
    "Bangladesh Agricultural Development Corporation, Pabna (BADC)",
  "বাংলাদেশ কৃষি উন্নয়ন কর্পোরেশন, পাবনা। (BADC)":
    "Bangladesh Agricultural Development Corporation, Pabna (BADC)",
  "পানি উন্নয়ন বোর্ড, পাবনা। (BWDB)":
    "Bangladesh Water Development Board, Pabna (BWDB)",
  "পানি উন্নয়ন বোর্ড, পাবনা। (BWDB)":
    "Bangladesh Water Development Board, Pabna (BWDB)",
  "পাবনা পৌরসভা, পাবনা": "Pabna Pourashava, Pabna",
  "শিক্ষা প্রকৌশল অধিদপ্তর, পাবনা। (EED)":
    "Education Engineering Department, Pabna (EED)",
  "স্বাস্থ্য প্রকৌশল অধিদপ্তর, পাবনা। (HED)":
    "Health Engineering Department, Pabna (HED)",
  "জনস্বাস্থ্য প্রকৌশল অধিদপ্তর, পাবনা। (DPHE)":
    "Department of Public Health Engineering, Pabna (DPHE)",
};

const translateOfficeName = (bangla: string): string => {
  const normalized = bangla.trim();
  if (TITLE_TO_SUBTITLE_MAP[normalized]) {
    return TITLE_TO_SUBTITLE_MAP[normalized];
  }
  const spellingNormalized = normalized
    .replace(/স্থানীয়/g, "স্থানীয")
    .replace(/উন্নয়ন/g, "উন্নয়ণ")
    .replace(/সড়ক/g, "সড়ক");
  for (const [key, val] of Object.entries(TITLE_TO_SUBTITLE_MAP)) {
    const keyNorm = key
      .replace(/স্থানীয়/g, "স্থানীয")
      .replace(/উন্নয়ন/g, "উন্নয়ণ")
      .replace(/সড়ক/g, "সড়ক");
    if (keyNorm === spellingNormalized) {
      return val;
    }
  }

  let english = normalized;
  const placeMap: Record<string, string> = {
    পাবনা: "Pabna",
    ঢাকা: "Dhaka",
    ফরিদপুর: "Faridpur",
    বেড়া: "Bera",
    চাটমোহর: "Chatmohar",
    সুজানগর: "Sujanagar",
    ঈশ্বরদী: "Ishwardi",
    ভাঙ্গুড়া: "Bhangura",
    আটঘরিয়া: "Atgharia",
    সাথিয়া: "Santhia",
    সাঁথিয়া: "Santhia",
  };
  const phraseMap: Record<string, string> = {
    "গণপূর্ত বিভাগ": "Public Works Department",
    "স্থানীয় সরকার প্রকৌশল অধিদপ্তর": "Local Government Engineering Department",
    "স্থানীয় সরকার প্রকৌশল অধিদপ্তর":
      "Local Government Engineering Department",
    "সড়ক ও জনপথ বিভাগ": "Roads and Highways Department",
    "সড়ক ও জনপথ বিভাগ": "Roads and Highways Department",
    "বাংলাদেশ কৃষি উন্নয়ন কর্পোরেশন":
      "Bangladesh Agricultural Development Corporation",
    "বাংলাদেশ কৃষি উন্নয়ন কর্পোরেশন":
      "Bangladesh Agricultural Development Corporation",
    "পানি উন্নয়ন বোর্ড": "Bangladesh Water Development Board",
    "পানি উন্নয়ন বোর্ড": "Bangladesh Water Development Board",
    "শিক্ষা প্রকৌশল অধিদপ্তর": "Education Engineering Department",
    "স্বাস্থ্য প্রকৌশল অধিদপ্তর": "Health Engineering Department",
    "জনস্বাস্থ্য প্রকৌশল অধিদপ্তর": "Department of Public Health Engineering",
  };

  for (const [bnPhrase, enPhrase] of Object.entries(phraseMap)) {
    if (english.includes(bnPhrase)) {
      english = english.replace(bnPhrase, enPhrase);
    }
  }
  for (const [bnPlace, enPlace] of Object.entries(placeMap)) {
    if (english.includes(bnPlace)) {
      english = english.replace(bnPlace, enPlace);
    }
  }

  english = english
    .replace(/পৌরসভা/g, "Pourashava")
    .replace(/বিভাগ/g, "Department")
    .replace(/অধিদপ্তর/g, "Department")
    .replace(/অধিদপ্ততর/g, "Department")
    .replace(/বোর্ড/g, "Board")
    .replace(/কর্পোরেশন/g, "Corporation")
    .replace(/।/g, "")
    .trim();

  english = english.replace(/\s+/g, " ");
  return english;
};

const DEFAULT_WARNING_OPTIONS = [
  "ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট দিতে হবে।",
  "শুধুমাত্র পাবনা জেলার লাইসেন্সধারী ঠিকাদারগণ অংশগ্রহণ করতে পারবেন।",
  "উপরে উল্লেখিত শর্তসমূহ পূরণকারী ঠিকাদারগণ অংশ গ্রহণ করতে পারবে।",
];

const DEFAULT_PAY_ORDER_OPTIONS = [
  "Executive Engineer, Pabna PWD Division, Pabna",
  "Executive Engineer, LGED, Pabna",
  "Executive Engineer, RHD, Pabna",
  "Executive Engineer, BADC, Pabna",
  "Executive Engineer, BWDB, Pabna",
  "Pabna Pourashava, Pabna",
  "Executive Engineer, EED, Pabna",
  "Executive Engineer, HED, Pabna",
  "Executive Engineer, DPHE, Pabna",
];

const DEPARTMENT_CODES = [
  "PWD",
  "LGED",
  "RHD",
  "BADC",
  "BWDB",
  "EED",
  "HED",
  "DPHE",
] as const;

const extractDepartmentCode = (text: string): string | null => {
  if (!text) return null;
  const upper = text.toUpperCase();
  for (const code of DEPARTMENT_CODES) {
    const regex = new RegExp(`(^|[^A-Z0-9])${code}([^A-Z0-9]|$)`, "i");
    if (regex.test(upper)) {
      return code;
    }
  }
  return null;
};

const KEYWORD_MATCH_GROUPS: RegExp[] = [
  /ইলেকট্রিক্যাল|ইলেক্ট্রিক্যাল|electrical|e\/m|\bem\b/i,
  /সিভিল|civil/i,
  /সিরাজগঞ্জ|sirajganj/i,
  /নাটোর|natore/i,
  /ফরিদপুর|faridpur/i,
  /বগুড়া|বগুড়া|bogura|bogra/i,
  /রাজশাহী|rajshahi/i,
  /ঢাকা|dhaka/i,
  /পাবনা|pabna/i,
];

const findOptionByDepartmentCode = (
  sourceText: string,
  options: string[],
): string | null => {
  const code = extractDepartmentCode(sourceText);
  if (!code) return null;
  const regex = new RegExp(`(^|[^A-Z0-9])${code}([^A-Z0-9]|$)`, "i");
  const matches = options.filter((opt) => regex.test(opt));
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  let bestMatch = matches[0];
  let bestScore = -1;
  for (const candidate of matches) {
    let score = 0;
    for (const kwRegex of KEYWORD_MATCH_GROUPS) {
      if (kwRegex.test(sourceText) && kwRegex.test(candidate)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = candidate;
    }
  }
  return bestMatch;
};

// ----------------------------------------------------
// 2. Main Multi-Table Tender Notice Studio Form Component
// ----------------------------------------------------
export default function NoticeForm({ notice }: NoticeFormProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const sessionUser = session?.user as any;
  const isStaffUser = isStaffRole(
    sessionUser?.accessRole,
    Boolean(sessionUser?.isSuperAdmin),
  );
  const isEdit = !!notice;
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Dropdown Open State Sync
  const [openSelect, setOpenSelect] = useState<string | null>(null);

  // Base Form Fields
  const [title, setTitle] = useState(notice?.title || "");
  // Title custom dropdown states (live shared across all dashboard users via /api/notice-presets)
  // Separated per category: LTM titles, OTM titles, and Rich Description titles
  const [ltmTitleOptions, setLtmTitleOptions] = useState<string[]>(DEFAULT_TITLE_OPTIONS);
  const [otmTitleOptions, setOtmTitleOptions] = useState<string[]>(DEFAULT_TITLE_OPTIONS);
  const [richTitleOptions, setRichTitleOptions] = useState<string[]>([]);
  const [newOptionInput, setNewOptionInput] = useState("");
  const [editingTitleOption, setEditingTitleOption] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState("");
  const [showTitleDropdown, setShowTitleDropdown] = useState(false);
  const [titleCounts, setTitleCounts] = useState<Record<string, number>>({});
  const [ltmTitleCounts, setLtmTitleCounts] = useState<Record<string, number>>({});
  const [otmTitleCounts, setOtmTitleCounts] = useState<Record<string, number>>({});
  const [richTitleCounts, setRichTitleCounts] = useState<Record<string, number>>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Subtitle custom dropdown states (live shared across all dashboard users via /api/notice-presets)
  const [subTitle, setSubTitle] = useState("");
  const [showSubTitleDropdown, setShowSubTitleDropdown] = useState(false);
  const subTitleDropdownRef = useRef<HTMLDivElement>(null);
  const [subTitleOptions, setSubTitleOptions] = useState<string[]>(DEFAULT_SUBTITLE_OPTIONS);
  const [newSubTitleInput, setNewSubTitleInput] = useState("");
  const [editingSubTitleOption, setEditingSubTitleOption] = useState<string | null>(null);
  const [editingSubTitleValue, setEditingSubTitleValue] = useState("");
  const [activeSubTitleDropdown, setActiveSubTitleDropdown] = useState<
    number | null
  >(null);

  const fetchLatestSharedPresets = async (syncNoticeSubtitle = false) => {
    try {
      const res = await fetch(`/api/notice-presets?_ts=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (!data?.success) return;

      let loadedLtmTitles: string[] = Array.isArray(data.ltmTitleOptions)
        ? data.ltmTitleOptions
        : Array.isArray(data.titleOptions)
          ? data.titleOptions
          : DEFAULT_TITLE_OPTIONS;
      let loadedOtmTitles: string[] = Array.isArray(data.otmTitleOptions)
        ? data.otmTitleOptions
        : Array.isArray(data.titleOptions)
          ? data.titleOptions
          : DEFAULT_TITLE_OPTIONS;
      let loadedSubs: string[] = Array.isArray(data.subTitleOptions)
        ? data.subTitleOptions
        : DEFAULT_SUBTITLE_OPTIONS;
      let loadedRichTitles: string[] = Array.isArray(data.richTitleOptions)
        ? data.richTitleOptions
        : [];

      if (notice?.title) {
        if (notice?.type === "TEXT") {
          if (!loadedRichTitles.includes(notice.title)) {
            loadedRichTitles = [...loadedRichTitles, notice.title];
          }
        } else if ((notice?.category || "").toUpperCase() === "OTM") {
          if (!loadedOtmTitles.includes(notice.title)) {
            loadedOtmTitles = [...loadedOtmTitles, notice.title];
          }
        } else if (!loadedLtmTitles.includes(notice.title)) {
          loadedLtmTitles = [...loadedLtmTitles, notice.title];
        }
      }

      if (notice?.tableData) {
        try {
          const v3Data = parseNoticeTableData(notice.tableData);
          if (v3Data.tables && v3Data.tables.length > 0) {
            v3Data.tables.forEach((table: any) => {
              const sub = table.subtitle || table.subTitle;
              if (sub && !loadedSubs.includes(sub)) {
                loadedSubs = [...loadedSubs, sub];
              }
            });
            if (syncNoticeSubtitle) {
              const firstSub =
                v3Data.tables[0].subtitle || (v3Data.tables[0] as any).subTitle;
              if (firstSub) {
                setSubTitle(firstSub);
              }
            }
          }
        } catch {}
      }

      setLtmTitleOptions(loadedLtmTitles);
      setOtmTitleOptions(loadedOtmTitles);
      setSubTitleOptions(loadedSubs);
      setRichTitleOptions(loadedRichTitles);
    } catch (err) {
      console.error("Failed to fetch shared notice presets:", err);
    }
  };

  const syncPresetMutation = async (payload: {
    type: "title" | "ltm_title" | "otm_title" | "subtitle" | "rich_title";
    action: "add" | "edit" | "delete";
    value?: string;
    oldValue?: string;
    newValue?: string;
  }) => {
    try {
      const res = await fetch("/api/notice-presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
      const data = await res.json();
      if (data?.success) {
        if (Array.isArray(data.ltmTitleOptions)) setLtmTitleOptions(data.ltmTitleOptions);
        if (Array.isArray(data.otmTitleOptions)) setOtmTitleOptions(data.otmTitleOptions);
        if (Array.isArray(data.subTitleOptions)) setSubTitleOptions(data.subTitleOptions);
        if (Array.isArray(data.richTitleOptions)) setRichTitleOptions(data.richTitleOptions);
      } else {
        if (data?.message) setErrorMessage(data.message);
        await fetchLatestSharedPresets(false);
      }
    } catch (err) {
      console.error("Failed to sync notice preset:", err);
      await fetchLatestSharedPresets(false);
    }
  };

  const handleAddSubTitleOption = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!subTitleOptions.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
      setSubTitleOptions((prev) => [trimmed, ...prev]);
    }
    void syncPresetMutation({ type: "subtitle", action: "add", value: trimmed });
  };

  const handleSaveEditSubTitleOption = async (
    e: React.MouseEvent | React.KeyboardEvent,
    oldVal: string,
  ) => {
    e.stopPropagation();
    const trimmed = editingSubTitleValue.trim();
    if (!trimmed || trimmed === oldVal) {
      setEditingSubTitleOption(null);
      setEditingSubTitleValue("");
      return;
    }
    setSubTitleOptions((prev) =>
      prev.map((o) => (o === oldVal ? trimmed : o)),
    );
    if (subTitle.includes(oldVal)) {
      const nextFormatted = getFormattedSubTitle(trimmed, category);
      setSubTitle(nextFormatted);
      setTablesList((prev) =>
        prev.map((t) => ({ ...t, subTitle: nextFormatted })),
      );
    }
    setEditingSubTitleOption(null);
    setEditingSubTitleValue("");
    await syncPresetMutation({
      type: "subtitle",
      action: "edit",
      oldValue: oldVal,
      newValue: trimmed,
    });
  };

  const handleDeleteSubTitleOption = (
    e: React.MouseEvent,
    optionToDelete: string,
  ) => {
    e.stopPropagation();
    setSubTitleOptions((prev) => prev.filter((o) => o !== optionToDelete));
    if (editingSubTitleOption === optionToDelete) {
      setEditingSubTitleOption(null);
      setEditingSubTitleValue("");
    }
    void syncPresetMutation({
      type: "subtitle",
      action: "delete",
      value: optionToDelete,
    });
  };

  const handleAddCategoryTitleOption = (
    targetType: "ltm_title" | "otm_title",
    val: string,
  ) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    const setter =
      targetType === "otm_title" ? setOtmTitleOptions : setLtmTitleOptions;
    const currentList =
      targetType === "otm_title" ? otmTitleOptions : ltmTitleOptions;
    if (!currentList.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
      setter((prev) => [trimmed, ...prev]);
    }
    void syncPresetMutation({ type: targetType, action: "add", value: trimmed });
  };

  const handleSaveEditCategoryTitleOption = async (
    targetType: "ltm_title" | "otm_title",
    e: React.MouseEvent | React.KeyboardEvent,
    oldVal: string,
  ) => {
    e.stopPropagation();
    const trimmed = editingTitleValue.trim();
    if (!trimmed || trimmed === oldVal) {
      setEditingTitleOption(null);
      setEditingTitleValue("");
      return;
    }
    const setter =
      targetType === "otm_title" ? setOtmTitleOptions : setLtmTitleOptions;
    setter((prev) => prev.map((o) => (o === oldVal ? trimmed : o)));
    if (title === oldVal) {
      setTitle(trimmed);
      setTablesList((prev) =>
        prev.map((t) => ({ ...t, officeName: trimmed })),
      );
    }
    setEditingTitleOption(null);
    setEditingTitleValue("");
    await syncPresetMutation({
      type: targetType,
      action: "edit",
      oldValue: oldVal,
      newValue: trimmed,
    });
  };

  const handleDeleteCategoryTitleOption = (
    targetType: "ltm_title" | "otm_title",
    e: React.MouseEvent,
    optionToDelete: string,
  ) => {
    e.stopPropagation();
    const setter =
      targetType === "otm_title" ? setOtmTitleOptions : setLtmTitleOptions;
    setter((prev) => prev.filter((o) => o !== optionToDelete));
    if (editingTitleOption === optionToDelete) {
      setEditingTitleOption(null);
      setEditingTitleValue("");
    }
    void syncPresetMutation({
      type: targetType,
      action: "delete",
      value: optionToDelete,
    });
  };

  const handleAddRichTitleOption = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!richTitleOptions.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
      setRichTitleOptions((prev) => [trimmed, ...prev]);
    }
    void syncPresetMutation({ type: "rich_title", action: "add", value: trimmed });
  };

  const handleSaveEditRichTitleOption = async (
    e: React.MouseEvent | React.KeyboardEvent,
    oldVal: string,
  ) => {
    e.stopPropagation();
    const trimmed = editingTitleValue.trim();
    if (!trimmed || trimmed === oldVal) {
      setEditingTitleOption(null);
      setEditingTitleValue("");
      return;
    }
    setRichTitleOptions((prev) => prev.map((o) => (o === oldVal ? trimmed : o)));
    if (title === oldVal) {
      setTitle(trimmed);
    }
    setEditingTitleOption(null);
    setEditingTitleValue("");
    await syncPresetMutation({
      type: "rich_title",
      action: "edit",
      oldValue: oldVal,
      newValue: trimmed,
    });
  };

  const handleDeleteRichTitleOption = (
    e: React.MouseEvent,
    optionToDelete: string,
  ) => {
    e.stopPropagation();
    setRichTitleOptions((prev) => prev.filter((o) => o !== optionToDelete));
    if (editingTitleOption === optionToDelete) {
      setEditingTitleOption(null);
      setEditingTitleValue("");
    }
    void syncPresetMutation({
      type: "rich_title",
      action: "delete",
      value: optionToDelete,
    });
  };

  // Sync shared live title & subtitle presets from MySQL DB for all users
  useEffect(() => {
    let active = true;

    void fetchLatestSharedPresets(true);

    // Refresh live from DB whenever user switches back to this tab/window
    const handleWindowFocus = () => {
      if (active) {
        void fetchLatestSharedPresets(false);
      }
    };
    const handleVisibilityChange = () => {
      if (active && document.visibilityState === "visible") {
        void fetchLatestSharedPresets(false);
      }
    };
    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Fetch dynamic counts grouped by title & category
    async function fetchCounts() {
      const res = await getNoticeCountsByTitle();
      if (active && res.success) {
        setTitleCounts(res.counts || {});
        setLtmTitleCounts(res.ltmCounts || {});
        setOtmTitleCounts(res.otmCounts || {});
        setRichTitleCounts(res.richCounts || {});
      }
    }
    fetchCounts();

    return () => {
      active = false;
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [notice]);

  // Warning custom dropdown states
  const [warningOptions, setWarningOptions] = useState<string[]>([]);
  const [newWarningOptionInput, setNewWarningOptionInput] = useState("");
  const [activeWarningDropdown, setActiveWarningDropdown] = useState<
    number | null
  >(null);

  // BD Pay Order To custom searchable & editable dropdown states
  const [payOrderOptions, setPayOrderOptions] = useState<string[]>([]);
  const [newPayOrderOptionInput, setNewPayOrderOptionInput] = useState("");
  const [isPayOrderMainFiltering, setIsPayOrderMainFiltering] = useState(false);
  const [activePayOrderDropdown, setActivePayOrderDropdown] = useState<
    number | null
  >(null);
  const payOrderDirtyRef = useRef(false);

  const handleAddPayOrderOption = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    setPayOrderOptions((prev) => {
      if (prev.includes(trimmed)) return prev;
      const updated = [trimmed, ...prev];
      localStorage.setItem(
        "btc_notice_payorder_options",
        JSON.stringify(updated),
      );
      return updated;
    });
  };

  const handleDeletePayOrderOption = (
    e: React.MouseEvent,
    optionToDelete: string,
  ) => {
    e.stopPropagation();
    setPayOrderOptions((prev) => {
      const updated = prev.filter((o) => o !== optionToDelete);
      localStorage.setItem(
        "btc_notice_payorder_options",
        JSON.stringify(updated),
      );
      return updated;
    });
  };

  // Sync BD Pay Order To options
  useEffect(() => {
    const saved = localStorage.getItem("btc_notice_payorder_options");
    let initialOptions = DEFAULT_PAY_ORDER_OPTIONS;
    if (saved) {
      try {
        initialOptions = JSON.parse(saved);
      } catch (e) { }
    }

    if (notice?.tableData) {
      try {
        const v3Data = parseNoticeTableData(notice.tableData);
        if (v3Data.tables && v3Data.tables.length > 0) {
          v3Data.tables.forEach((table: any) => {
            const po = (table.payOrderTo || v3Data.sharedFooter?.payOrderTo || "").trim();
            if (po && !initialOptions.includes(po)) {
              initialOptions = [po, ...initialOptions];
            }
          });
        }
      } catch (err) { }
    }

    setPayOrderOptions(initialOptions);
  }, [notice]);

  const handleAddWarningOption = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (warningOptions.includes(trimmed)) return;
    const updated = [trimmed, ...warningOptions];
    setWarningOptions(updated);
    localStorage.setItem("btc_notice_warning_options", JSON.stringify(updated));
  };

  const handleDeleteWarningOption = (
    e: React.MouseEvent,
    optionToDelete: string,
  ) => {
    e.stopPropagation();
    const updated = warningOptions.filter((o) => o !== optionToDelete);
    setWarningOptions(updated);
    localStorage.setItem("btc_notice_warning_options", JSON.stringify(updated));
  };

  // Sync warning options
  useEffect(() => {
    const saved = localStorage.getItem("btc_notice_warning_options");
    let initialOptions = DEFAULT_WARNING_OPTIONS;
    if (saved) {
      try {
        initialOptions = JSON.parse(saved);
      } catch (e) { }
    }

    if (notice?.tableData) {
      try {
        const v3Data = parseNoticeTableData(notice.tableData);
        if (v3Data.tables && v3Data.tables.length > 0) {
          v3Data.tables.forEach((table: any) => {
            const warn = table.bottomWarning || v3Data.sharedFooter?.bottomWarning;
            if (warn && !initialOptions.includes(warn)) {
              initialOptions = [...initialOptions, warn];
            }
          });
        }
      } catch (err) { }
    }

    setWarningOptions(initialOptions);
  }, [notice]);

  // Location custom dropdown states
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [newLocationOptionInput, setNewLocationOptionInput] = useState("");
  const [activeLocationDropdown, setActiveLocationDropdown] = useState<
    number | null
  >(null);

  const handleAddLocationOption = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (locationOptions.includes(trimmed)) return;
    const updated = [trimmed, ...locationOptions];
    setLocationOptions(updated);
    localStorage.setItem(
      "btc_notice_location_options",
      JSON.stringify(updated),
    );
  };

  const handleDeleteLocationOption = (
    e: React.MouseEvent,
    optionToDelete: string,
  ) => {
    e.stopPropagation();
    const updated = locationOptions.filter((o) => o !== optionToDelete);
    setLocationOptions(updated);
    localStorage.setItem(
      "btc_notice_location_options",
      JSON.stringify(updated),
    );
  };

  const handleLocationChange = (tIdx: number, val: string) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;

        // Find Location column index
        const locIdx = (t.headers || []).findIndex((h: string) => {
          const lower = (h || "").toLowerCase();
          return (
            lower.includes("location") ||
            lower.includes("লোকেশন") ||
            lower.includes("স্থান")
          );
        });

        const updatedRows = t.rows.map((row: any) => {
          if (locIdx !== -1 && Array.isArray(row)) {
            const nextRow = [...row];
            nextRow[locIdx] = val;
            return nextRow;
          }
          return row;
        });

        return {
          ...t,
          workLocation: val,
          rows: updatedRows,
        };
      }),
    );
  };

  // Sync location options
  useEffect(() => {
    const saved = localStorage.getItem("btc_notice_location_options");
    let initialOptions = LOCATION_SUGGESTIONS;
    if (saved) {
      try {
        initialOptions = JSON.parse(saved);
      } catch (e) { }
    }

    if (notice?.tableData) {
      try {
        const v3Data = parseNoticeTableData(notice.tableData);
        if (v3Data.tables && v3Data.tables.length > 0) {
          v3Data.tables.forEach((table: any) => {
            if (
              table.workLocation &&
              !initialOptions.includes(table.workLocation)
            ) {
              initialOptions = [...initialOptions, table.workLocation];
            }
          });
        }
      } catch (err) { }
    }

    setLocationOptions(initialOptions);
  }, [notice]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowTitleDropdown(false);
      }

      if (
        subTitleDropdownRef.current &&
        !subTitleDropdownRef.current.contains(e.target as Node)
      ) {
        setShowSubTitleDropdown(false);
      }

      const target = e.target as HTMLElement;
      if (!target.closest(".warning-dropdown-container")) {
        setActiveWarningDropdown(null);
      }
      if (!target.closest(".payorder-dropdown-container")) {
        setActivePayOrderDropdown(null);
      }
      if (!target.closest(".location-dropdown-container")) {
        setActiveLocationDropdown(null);
      }
      if (!target.closest(".subtitle-dropdown-container")) {
        setActiveSubTitleDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);
  const [category, setCategory] = useState(notice?.category || "LTM");
  const [status, setStatus] = useState(notice?.status || "active");
  const [year, setYear] = useState(() =>
    normalizeFiscalYear(notice?.year, notice?.publishDate || notice?.createdAt),
  );

  // Schedule Modal State
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [modalScheduledDate, setModalScheduledDate] = useState("");
  const [modalScheduledDateOnly, setModalScheduledDateOnly] = useState("");
  const [modalScheduledTimeOnly, setModalScheduledTimeOnly] = useState("");

  const formatIsoToDmy = (isoStr: string) => {
    if (!isoStr) return "";
    const datePart = isoStr.includes("T") ? isoStr.split("T")[0] : isoStr;
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      const [y, m, d] = datePart.split("-");
      return `${d}-${m}-${y}`;
    }
    return isoStr;
  };

  const formatIsoToDmyHms = (dateValue: any) => {
    if (!dateValue) return "";
    const dateObj = new Date(dateValue);
    if (isNaN(dateObj.getTime())) return "";

    try {
      // Date in Asia/Dhaka
      const dateParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
        .format(dateObj)
        .split("-"); // [YYYY, MM, DD]

      // Time in Asia/Dhaka
      const timeParts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
        .format(dateObj)
        .split(" "); // e.g. ["10:30", "AM"]

      const dateStr = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
      const timeStr = timeParts.join(" ");
      return `${dateStr} ${timeStr}`;
    } catch (e) {
      // Fallback to local browser formatting
      const d = String(dateObj.getDate()).padStart(2, "0");
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const y = dateObj.getFullYear();
      let hours = dateObj.getHours();
      const minutes = String(dateObj.getMinutes()).padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12;
      hours = hours ? hours : 12;
      const h = String(hours).padStart(2, "0");
      return `${d}-${m}-${y} ${h}:${minutes} ${ampm}`;
    }
  };

  const formatPublishDateForState = (dateValue: any) => {
    if (!dateValue) return "";
    const dateObj = new Date(dateValue);
    if (isNaN(dateObj.getTime())) return "";

    // Check time in Dhaka timezone
    let dhakaHours = 0;
    let dhakaMinutes = 0;
    try {
      const timeParts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
        .format(dateObj)
        .split(":");
      dhakaHours = parseInt(timeParts[0]);
      dhakaMinutes = parseInt(timeParts[1]);
    } catch (e) {
      // Fallback to local time if Intl fails
      dhakaHours = dateObj.getHours();
      dhakaMinutes = dateObj.getMinutes();
    }

    const hasTime =
      !(dhakaHours === 0 && dhakaMinutes === 0) &&
      !(dhakaHours === 23 && dhakaMinutes === 59);
    const isFuture = dateObj > new Date();

    if (isFuture || hasTime) {
      return formatIsoToDmyHms(dateObj);
    }

    // Otherwise, standard DD-MM-YYYY in Asia/Dhaka timezone
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
        .format(dateObj)
        .split("-");
      // parts is [YYYY, MM, DD]
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    } catch (e) {
      const d = String(dateObj.getDate()).padStart(2, "0");
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const y = dateObj.getFullYear();
      return `${d}-${m}-${y}`;
    }
  };

  const parseDateTimeDmyToDate = (str: string): Date | null => {
    if (!str) return null;
    const trimmed = str.trim();
    // Case 1: Simple date "DD-MM-YYYY"
    if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
      const [d, m, y] = trimmed.split("-");
      return new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    }
    // Case 2: Date and time "DD-MM-YYYY hh:mm AM/PM" or similar, like from Flatpickr
    // Format: "d-m-Y h:i K" -> e.g. "22-05-2026 05:30 PM"
    const match = trimmed.match(
      /^(\d{2})-(\d{2})-(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?$/i,
    );
    if (match) {
      const [_, d, m, y, hStr, minStr, ampm] = match;
      let hours = parseInt(hStr);
      const minutes = parseInt(minStr);
      if (ampm) {
        if (ampm.toUpperCase() === "PM" && hours < 12) {
          hours += 12;
        } else if (ampm.toUpperCase() === "AM" && hours === 12) {
          hours = 0;
        }
      }
      return new Date(
        parseInt(y),
        parseInt(m) - 1,
        parseInt(d),
        hours,
        minutes,
      );
    }

    // Fallback: try raw JS Date parsing
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
    return null;
  };

  const formatCellDateToDmy = (cellStr: string) => {
    if (!cellStr) return "";
    const str = String(cellStr).trim();

    // If it's an ISO date string like 2026-05-19T00:00:00.000Z
    if (str.includes("T")) {
      const datePart = str.split("T")[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        const [y, m, d] = datePart.split("-");
        return `${d}-${m}-${y}`;
      }
    }

    // If it has time part, e.g. "2026-05-20 05:00 PM"
    const parts = str.split(/\s+/);
    const datePart = parts[0];
    const timePart = parts.slice(1).join(" ");

    let formattedDate = datePart;
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      const [y, m, d] = datePart.split("-");
      formattedDate = `${d}-${m}-${y}`;
    } else if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/.test(datePart)) {
      formattedDate = datePart.replace(/\//g, "-");
      // ensure leading zero for day and month
      const dParts = formattedDate.split("-");
      const d = dParts[0].padStart(2, "0");
      const m = dParts[1].padStart(2, "0");
      const y = dParts[2];
      formattedDate = `${d}-${m}-${y}`;
    }

    return timePart ? `${formattedDate} ${timePart}` : formattedDate;
  };

  const formatLastDateForState = (dateValue: any) => {
    if (!dateValue) return "";
    const formatted = formatPublishDateForState(dateValue);
    if (!formatted) return "";
    return /\d{1,2}:\d{2}/.test(formatted)
      ? formatted
      : `${formatted} ${DEFAULT_SUBMISSION_TIME}`;
  };

  const [publishDate, setPublishDate] = useState(
    notice?.publishDate
      ? formatPublishDateForState(notice.publishDate)
      : isEdit
        ? ""
        : formatPublishDateForState(new Date()),
  );
  const [lastDate, setLastDate] = useState(
    notice?.lastDate ? formatLastDateForState(notice.lastDate) : "",
  );
  const prevLastDateRef = useRef(lastDate);
  const [flatpickrReady, setFlatpickrReady] = useState(false);
  const [lotteryDate, setLotteryDate] = useState(
    notice?.lotteryDate ? formatPublishDateForState(notice.lotteryDate) : "",
  );

  // Combinable Section Switches
  const [enableFile, setEnableFile] = useState(
    notice ? !!notice.filePath : false,
  );
  const [enableText, setEnableText] = useState(
    notice ? !!notice.content : false,
  );
  const [enableTables, setEnableTables] = useState(
    notice ? !!notice.tableData : true,
  );
  const isRichDescriptionOnly = enableText && !enableTables && !enableFile;

  // Text notice description content
  const [content, setContent] = useState(notice?.content || "");

  // Multiple Tables Array
  const [tablesList, setTablesList] = useState<TableSpec[]>(
    notice?.tableData
      ? []
      : [
        {
          id: "tbl-init",
          type: "pwd_ltm",
          officeName: "গণপূর্ত বিভাগ, পাবনা।",
          noticeDateBlock: "",
          lastDateBlock: "",
          lotteryDateBlock: "",
          payOrderTo: "Executive Engineer, Pabna PWD Division, Pabna",
          moreInfo:
            "Engr. Md. Shah Alom B.Sc. Engr.(Civil)\nMobile No: 01711-805086\nL M B Market 1st Floor, Pabna.\nWeb: www.egpbtc.com",
          bottomWarning: "ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট দিতে হবে।",
          headers: [...HEADERS_MAP.LTM],
          rows: [
            [
              "",
              "",
              "",
              "LTM",
              "",
              "",
              "",
              "",
              "",
            ],
          ],
          columnColors: HEADERS_MAP.LTM.map(() => "#ffffff"),
          winnerRowColors: ["#ffffff"],
          headerBgColor: DEFAULT_LIGHT_LTM_HEADER_BG,
        },
      ],
  );

  // Real-time file upload preview state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileUrl, setSelectedFileUrl] = useState<string | null>(null);

  // Modal Previewer State
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [modalPreviewUrl, setModalPreviewUrl] = useState<string | null>(null);
  const [modalPreviewType, setModalPreviewType] = useState<
    "image" | "pdf" | null
  >(null);

  // Clean up ObjectURL when component unmounts or changes
  useEffect(() => {
    return () => {
      if (selectedFileUrl && selectedFileUrl.startsWith("blob:")) {
        URL.revokeObjectURL(selectedFileUrl);
      }
    };
  }, [selectedFileUrl]);

  // Excel Import Modal State
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [showCategoryExcelModal, setShowCategoryExcelModal] = useState(false);

  const handleApplyCategoryExcel = (importData: CategoryNoticeImportData) => {
    const formUpdate = adaptCategoryImportToNoticeForm(importData, tablesList);
    setTitle(formUpdate.title);
    if (formUpdate.title && formUpdate.title.trim()) {
      handleAddCategoryTitleOption(
        formUpdate.category === "OTM" ? "otm_title" : "ltm_title",
        formUpdate.title,
      );
    }
    setSubTitle(formUpdate.subTitle);
    setCategory(formUpdate.category);
    setYear(normalizeFiscalYear(formUpdate.year, formUpdate.publishDate));
    if (formUpdate.publishDate) setPublishDate(formUpdate.publishDate);
    setLastDate(formUpdate.lastDate || "");
    if (formUpdate.lotteryDate) setLotteryDate(formUpdate.lotteryDate);
    setEnableTables(true);

    // Fill any missing selling date cells across imported rows if another row or lastDate has it
    const normalizedImportedTables = (formUpdate.tablesList || []).map((tbl: any) => {
      const lastDateColIdx = getLastDateColIdx(tbl.headers || []);
      if (lastDateColIdx === -1 || !Array.isArray(tbl.rows)) return tbl;
      const firstRowDate =
        tbl.rows
          .map((r: any) => (Array.isArray(r) ? (r[lastDateColIdx] || "").trim() : ""))
          .find(Boolean) || "";
      const fallback = (formUpdate.lastDate || "").trim()
        ? /\d{1,2}:\d{2}/.test(formUpdate.lastDate)
          ? formUpdate.lastDate
          : `${formUpdate.lastDate} ${getCurrentDhakaTime12h()}`
        : firstRowDate;
      if (!fallback) {
        return {
          ...tbl,
          winnerRowColors: (tbl.rows || []).map(() => "#ffffff"),
        };
      }
      return {
        ...tbl,
        rows: tbl.rows.map((r: any) => {
          if (Array.isArray(r) && r.length > lastDateColIdx && !(r[lastDateColIdx] || "").trim()) {
            const copy = [...r];
            copy[lastDateColIdx] = fallback;
            return copy;
          }
          return r;
        }),
        winnerRowColors: (tbl.rows || []).map(() => "#ffffff"),
      };
    });

    setTablesList(normalizedImportedTables);
    setSuccessMessage(
      `Category Excel workbook (${formUpdate.category}) imported successfully! Notice details, ${formUpdate.tablesList[0]?.rows?.length || 0} tender rows, and footer are now loaded. Review and click Save Notice to persist.`
    );
    setTimeout(() => setSuccessMessage(""), 6000);
  };
  const [importTargetTableIdx, setImportTargetTableIdx] = useState<number>(0);
  const [clipboardData, setClipboardData] = useState<ParsedSheetData | null>(null);

  // Global Ctrl + V paste listener for tabular spreadsheet data
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      // If import modal is already open, do not intercept
      if (isExcelModalOpen) return;

      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        // If focused on a standard form input/textarea outside the table grid,
        // accept normal ordinary text/Bengali Ctrl+V paste completely untouched!
        if (tagName === "input" || tagName === "textarea") {
          const isInsideTableGrid = !!activeEl.closest(".studio-table");
          if (!isInsideTableGrid) {
            return;
          }
        }
      }

      const text = e.clipboardData?.getData("text/plain");
      if (!text) return;

      // Detect spreadsheet clipboard data: must contain tabs (\t) with multi-row or multi-column data
      const hasTab = text.includes("\t");
      const hasNewline = text.includes("\n");
      const isSpreadsheetData =
        hasTab && (hasNewline || text.split("\t").length >= 2);

      if (!isSpreadsheetData) {
        // Normal text paste inside or outside table cells proceeds without opening the modal
        return;
      }

      if (enableTables && tablesList.length > 0) {
        e.preventDefault();
        const parsed = parseClipboardText(text);
        if (parsed.rawRows.length > 0) {
          // Identify target table index if focused inside a specific table block
          let targetIdx = 0;
          if (activeEl) {
            const tableContainer = activeEl.closest("[data-table-index]");
            if (tableContainer) {
              const idxAttr = tableContainer.getAttribute("data-table-index");
              if (idxAttr) targetIdx = parseInt(idxAttr, 10) || 0;
            }
          }
          setClipboardData(parsed);
          setImportTargetTableIdx(targetIdx);
          setIsExcelModalOpen(true);
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [enableTables, tablesList.length, isExcelModalOpen]);

  const handleConfirmExcelImport = (
    importedRows: string[][],
    mode: "append" | "replace",
  ) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== importTargetTableIdx) return t;
        const cleanedImportedRows = importedRows.map((r) =>
          Array.isArray(r)
            ? r.map((c, cIdx) => {
                const hdr = t.headers?.[cIdx] || "";
                return isCurrencyColumn(hdr)
                  ? formatInputCurrency(String(c ?? ""), false)
                  : stripPointZeroZero(c);
              })
            : r,
        );
        const newRows =
          mode === "replace"
            ? cleanedImportedRows
            : [...t.rows, ...cleanedImportedRows];

        // Recalculate SL.NO if column present
        const slIdx = (t.headers || []).findIndex((hdr: string) => {
          const norm = (hdr || "").toLowerCase().replace(/[.\s]/g, "");
          return norm === "slno" || norm === "sl";
        });
        if (slIdx !== -1) {
          newRows.forEach((r, rIdx) => {
            r[slIdx] = (rIdx + 1).toString();
          });
        }

        // Fill any missing Schedule & BD Last Selling Date cells from notice lastDate
        const lastDateColIdx = getLastDateColIdx(t.headers || []);
        if (lastDateColIdx !== -1) {
          const fallbackDate = (lastDate || t.lastDateBlock || "").trim();
          const firstRowDate =
            newRows.map((r) => (r[lastDateColIdx] || "").trim()).find(Boolean) ||
            "";
          const targetFallback = fallbackDate
            ? /\d{1,2}:\d{2}/.test(fallbackDate)
              ? fallbackDate
              : `${fallbackDate} ${getCurrentDhakaTime12h()}`
            : firstRowDate;
          if (targetFallback) {
            newRows.forEach((r) => {
              if (r.length > lastDateColIdx && !(r[lastDateColIdx] || "").trim()) {
                r[lastDateColIdx] = targetFallback;
              }
            });
          }
        }

        const nextWinnerRowColors =
          mode === "replace"
            ? newRows.map(() => "#ffffff")
            : [
                ...(t.rows || []).map(
                  (_: any, ri: number) => t.winnerRowColors?.[ri] || "#ffffff",
                ),
                ...importedRows.map(() => "#ffffff"),
              ];

        return {
          ...t,
          rows: newRows,
          winnerRowColors: nextWinnerRowColors,
        };
      }),
    );
    setSuccessMessage(
      `Successfully ${mode === "append" ? "appended" : "replaced"} ${importedRows.length} rows from Excel.`,
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (selectedFileUrl && selectedFileUrl.startsWith("blob:")) {
        URL.revokeObjectURL(selectedFileUrl);
      }
      const url = URL.createObjectURL(file);
      setSelectedFileUrl(url);
    } else {
      setSelectedFile(null);
      if (selectedFileUrl && selectedFileUrl.startsWith("blob:")) {
        URL.revokeObjectURL(selectedFileUrl);
      }
      setSelectedFileUrl(null);
    }
  };

  // ----------------------------------------------------
  // Load CDN Flatpickr for beautiful datepickers
  // ----------------------------------------------------
  useEffect(() => {
    // Dynamic styles
    if (!document.getElementById("flatpickr-css")) {
      const link = document.createElement("link");
      link.id = "flatpickr-css";
      link.rel = "stylesheet";
      link.href =
        "https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css";
      document.head.appendChild(link);
    }

    // Dynamic library script
    if (!document.getElementById("flatpickr-js")) {
      const script = document.createElement("script");
      script.id = "flatpickr-js";
      script.src = "https://cdn.jsdelivr.net/npm/flatpickr";
      script.onload = () => {
        initFlatpickr();
        setFlatpickrReady(true);
      };
      document.head.appendChild(script);
    } else {
      initFlatpickr();
      if ((window as any).flatpickr) {
        setFlatpickrReady(true);
      }
    }

    function initFlatpickr() {
      if ((window as any).flatpickr) {
        const els = document.querySelectorAll(".flatpickr-date");
        els.forEach((el: any) => {
          if (el._flatpickr) {
            el._flatpickr.destroy();
          }
          const fieldName = el.getAttribute("name");
          if (fieldName === "lastDate") {
            (window as any).flatpickr(el, {
              enableTime: true,
              dateFormat: "d-m-Y h:i K",
              defaultHour: 17,
              defaultMinute: 0,
              allowInput: true,
              onChange: (_selectedDates: any, dateStr: string) => {
                setLastDate(dateStr);
              },
            });
          } else {
            (window as any).flatpickr(el, {
              dateFormat: "d-m-Y",
              allowInput: true,
              onChange: (_selectedDates: any, dateStr: string, instance: any) => {
                const nameAttr = instance.element.getAttribute("name");
                if (nameAttr === "publishDate") {
                  setPublishDate(dateStr);
                } else if (nameAttr === "lotteryDate") {
                  setLotteryDate(dateStr);
                }
              },
            });
          }
        });

        // Initialize Date picker for modal
        const modalDateEls = document.querySelectorAll(".flatpickr-date-modal");
        modalDateEls.forEach((el: any) => {
          if (el._flatpickr) {
            el._flatpickr.destroy();
          }
          (window as any).flatpickr(el, {
            dateFormat: "d-m-Y",
            allowInput: true,
            minDate: "today",
            defaultDate: modalScheduledDateOnly || "today",
            onChange: (selectedDates: any, dateStr: string) => {
              setModalScheduledDateOnly(dateStr);
            },
          });
        });

        // Initialize Time picker for modal
        const modalTimeEls = document.querySelectorAll(".flatpickr-time-modal");
        modalTimeEls.forEach((el: any) => {
          if (el._flatpickr) {
            el._flatpickr.destroy();
          }
          (window as any).flatpickr(el, {
            enableTime: true,
            noCalendar: true,
            dateFormat: "h:i K",
            allowInput: true,
            defaultDate: modalScheduledTimeOnly || "12:00 PM",
            onChange: (selectedDates: any, dateStr: string) => {
              setModalScheduledTimeOnly(dateStr);
            },
          });
        });
      }
    }

    return () => {
      document.querySelectorAll(".flatpickr-date").forEach((el: any) => {
        if (el._flatpickr) el._flatpickr.destroy();
      });
      document.querySelectorAll(".flatpickr-date-modal").forEach((el: any) => {
        if (el._flatpickr) el._flatpickr.destroy();
      });
      document.querySelectorAll(".flatpickr-time-modal").forEach((el: any) => {
        if (el._flatpickr) el._flatpickr.destroy();
      });
    };
  }, [showScheduleModal, category, isRichDescriptionOnly]);

  // Table date Flatpickr binding is handled lower in the file after handlers are initialized.

  // Load existing notice specifications if available in edit mode
  useEffect(() => {
    if (isEdit) {
      const isAutoResultPdf = notice.filePath && (notice.filePath.includes("-result.pdf") || notice.filePath.includes("-details.pdf"));
      setEnableFile(!!notice.filePath && !isAutoResultPdf);
      setEnableText(!!notice.content);
      setEnableTables(!!notice.tableData);

      if (notice.tableData) {
        try {
          const v3Data = parseNoticeTableData(notice.tableData);
          if (v3Data.tables && v3Data.tables.length > 0) {
            const formattedTables = v3Data.tables.map((table: any, tIdx: number) => {
              const noticeDateBlock = formatCellDateToDmy(
                table.noticeDateBlock,
              );
              const lastDateBlock =
                formatCellDateToDmy(table.lastDateBlock) ||
                (notice?.lastDate ? formatPublishDateForState(notice.lastDate) : "");
              const lotteryDateBlock = formatCellDateToDmy(
                table.lotteryDateBlock,
              );

              const { headers, rows, columnColors } = tableSpecToRowsArray(table);
              const lastDateColIdx = getLastDateColIdx(headers);
              const firstExistingRowDate =
                lastDateColIdx !== -1
                  ? rows
                      .map((r: string[]) => (r[lastDateColIdx] || "").trim())
                      .find(Boolean) || ""
                  : "";
              const fallbackRowSellingDate = lastDateBlock
                ? /\d{1,2}:\d{2}/.test(lastDateBlock)
                  ? lastDateBlock
                  : `${lastDateBlock} ${getCurrentDhakaTime12h()}`
                : firstExistingRowDate
                  ? formatCellDateToDmy(firstExistingRowDate)
                  : "";

              const formattedRows = rows.map((row: string[]) => {
                return row.map((cell: string, cIdx: number) => {
                  const headerName = (headers[cIdx] || "").toLowerCase();
                  const isDateField =
                    headerName.includes("date") ||
                    headerName.includes("time") ||
                    headerName.includes("তারিখ") ||
                    headerName.includes("সময়");
                  if (cIdx === lastDateColIdx && !(cell || "").trim() && fallbackRowSellingDate) {
                    return fallbackRowSellingDate;
                  }
                  if (isDateField && cell) {
                    return formatCellDateToDmy(cell);
                  }
                  if (isCurrencyColumn(headers[cIdx] || "")) {
                    return formatInputCurrency(String(cell ?? ""), false);
                  }
                  return stripPointZeroZero(cell);
                });
              });

              const savedWinnerColors: string[] = Array.isArray(
                table.extra?.winnerRowColors,
              )
                ? table.extra.winnerRowColors
                : [];

              const normalizedHeaders = headers.map((h: string) => {
                const lowerH = (h || "").toLowerCase().trim();
                if (lowerH === "tender security (bd)") {
                  return "(BD) Tender Security";
                }
                if (lowerH === "tender id" || lowerH === "tenderid") {
                  return "Tender ID";
                }
                return h;
              });

              return {
                id: table.id || `table-${tIdx + 1}`,
                type: table.tableType || "LTM",
                officeName: table.title || "",
                subTitle: table.subtitle || "",
                workLocation: table.workLocation || "",
                noticeDateBlock,
                lastDateBlock,
                lotteryDateBlock,
                payOrderTo: table.payOrderTo || v3Data.sharedFooter?.payOrderTo || "",
                moreInfo: table.moreInfo || v3Data.sharedFooter?.moreInfo || "",
                bottomWarning: table.bottomWarning || v3Data.sharedFooter?.bottomWarning || "",
                headers: normalizedHeaders,
                rows: formattedRows,
                columnColors: columnColors.map((c: string) =>
                  softenTableColor(c, "#ffffff", 232)
                ),
                winnerRowColors: formattedRows.map(
                  (_: any, ri: number) => savedWinnerColors[ri] || "#ffffff"
                ),
                headerBgColor: softenTableColor(
                  table.headerBgColor,
                  (notice?.category || category) === "OTM"
                    ? DEFAULT_LIGHT_OTM_HEADER_BG
                    : DEFAULT_LIGHT_LTM_HEADER_BG
                ),
                extra: table.extra,
              };
            });
            setTablesList(formattedTables);
          }
        } catch (err) {
          console.error("Failed to parse tableData", err);
        }
      }
    } else {
      // Set a default empty state or pre-populate with default table on add page if tables are enabled
      if (enableTables) {
        const targetHeaders = HEADERS_MAP[category] || HEADERS_MAP.LTM;
        const initialLastDateColIdx = getLastDateColIdx(targetHeaders);
        const initialRow = targetHeaders.map((hdr, idx) => {
          const normHdr = hdr.toUpperCase().replace(/\./g, "");
          if (normHdr === "SLNO") return "1";
          if (idx === initialLastDateColIdx && lastDate) {
            return /\d{1,2}:\d{2}/.test(lastDate)
              ? lastDate
              : `${lastDate} ${getCurrentDhakaTime12h()}`;
          }
          if (
            hdr.toLowerCase().includes("method") ||
            hdr.toLowerCase().includes("matho")
          ) {
            if (category === "OTM") return "OTM";
            if (category === "LTM") return "LTM";
            if (category === "LOTTERY_PENDING") return "Lottery Pending";
            if (category === "LOTTERY_RESULT") return "Lottery Result";
            return category;
          }
          return "";
        });

        const initialColors = targetHeaders.map(() => "#ffffff");
        const defaultHeaderBg =
          category === "OTM" ? DEFAULT_LIGHT_OTM_HEADER_BG : DEFAULT_LIGHT_LTM_HEADER_BG;

        setTablesList([
          {
            id: "tbl-init",
            type: "pwd_ltm",
            officeName: "গণপূর্ত বিভাগ, পাবনা।",
            noticeDateBlock: publishDate || "",
            lastDateBlock: lastDate || "",
            lotteryDateBlock: "",
            payOrderTo: "Executive Engineer, Pabna PWD Division, Pabna",
            moreInfo:
              "Engr. Md. Shah Alom B.Sc. Engr.(Civil)\nMobile No: 01711-805086\nL M B Market 1st Floor, Pabna.\nWeb: www.egpbtc.com",
            bottomWarning: "ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট দিতে হবে।",
            headers: targetHeaders,
            rows: [initialRow],
            columnColors: initialColors,
            winnerRowColors: ["#ffffff"],
            headerBgColor: defaultHeaderBg,
          },
        ]);
      } else {
        setTablesList([]);
      }
    }
  }, [isEdit, notice]);

  // Dynamically sync publishDate, lastDate and lotteryDate into all tables
  useEffect(() => {
    const lastDateChanged = lastDate !== prevLastDateRef.current;
    prevLastDateRef.current = lastDate;

    setTablesList((prev) => {
      let changed = false;
      const next = prev.map((table) => {
        let tableChanged = false;

        const newNoticeDate = publishDate || "";
        const oldNoticeDate = table.noticeDateBlock || "";

        const newLastDate = lastDate || "";
        const oldLastDate = table.lastDateBlock || "";

        const newLotteryDate = lotteryDate || "";
        const oldLotteryDate = table.lotteryDateBlock || "";

        let newRows = table.rows;
        if (Array.isArray(table.rows) && newLastDate) {
          const lastDateColIdx = getLastDateColIdx(table.headers || []);
          if (lastDateColIdx !== -1) {
            newRows = table.rows.map((row: any) => {
              if (Array.isArray(row) && row.length > lastDateColIdx) {
                const existingVal = (row[lastDateColIdx] || "").trim();
                // Update all rows when top Last Date is actively changed;
                // otherwise only fill empty cells so manually edited row dates are preserved.
                if (lastDateChanged || !existingVal) {
                  const timeMatch = existingVal.match(
                    /\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?\b/i,
                  );
                  const timePart = timeMatch
                    ? timeMatch[0]
                    : getCurrentDhakaTime12h();
                  const targetVal = /\d{1,2}:\d{2}/.test(newLastDate)
                    ? newLastDate
                    : `${newLastDate} ${timePart}`;
                  if (existingVal !== targetVal) {
                    tableChanged = true;
                    const newRow = [...row];
                    newRow[lastDateColIdx] = targetVal;
                    return newRow;
                  }
                }
              }
              return row;
            });
          }
        }

        if (
          oldNoticeDate !== newNoticeDate ||
          oldLastDate !== newLastDate ||
          oldLotteryDate !== newLotteryDate
        ) {
          tableChanged = true;
        }

        if (tableChanged) {
          changed = true;
          return {
            ...table,
            noticeDateBlock: newNoticeDate,
            lastDateBlock: newLastDate,
            lotteryDateBlock: newLotteryDate,
            rows: newRows,
          };
        }
        return table;
      });

      return changed ? next : prev;
    });
  }, [publishDate, lastDate, lotteryDate]);

  // Dynamically migrate table columns and structures based on the Notice Category selected
  useEffect(() => {
    setSubTitle((prev) => getFormattedSubTitle(prev, category));

    setTablesList((prev) => {
      if (prev.length === 0) return prev;
      return prev.map((table) => {
        if (table.type !== "pwd_ltm") return table;

        const targetHeaders = HEADERS_MAP[category] || HEADERS_MAP.LTM;
        const currentHeaders = table.headers || [];
        const currentRows = table.rows || [];

        // Migrate row cell contents based on fuzzy text matching
        const migratedRows = migrateTableRows(
          currentHeaders,
          currentRows,
          targetHeaders,
          category,
        );

        // Setup/Migrate column background colors
        const currentColors = table.columnColors || [];
        const migratedColors = targetHeaders.map((newHdr) => {
          // Winner column uses per-row winnerRowColors (default pure white)
          if (newHdr === "WINNER LIST NAME") return "#ffffff";

          // Match existing color if possible
          const oldColIdx = currentHeaders.findIndex((oldHdr: string) => {
            if (!oldHdr) return false;
            return (
              oldHdr.toLowerCase().replace(/\s+/g, "") ===
              newHdr.toLowerCase().replace(/\s+/g, "")
            );
          });
          if (oldColIdx !== -1 && currentColors[oldColIdx]) {
            return softenTableColor(currentColors[oldColIdx], "#ffffff", 232);
          }
          return "#ffffff"; // default cell bg
        });
        const migratedWinnerRowColors = migratedRows.map(
          (_: any, ri: number) => table.winnerRowColors?.[ri] || "#ffffff",
        );

        let defaultHeaderBg = table.headerBgColor;

        // Set dynamic default light header colors based on LTM vs OTM style
        if (
          !defaultHeaderBg ||
          defaultHeaderBg === "#ccffff" ||
          defaultHeaderBg === "#c2ffd8" ||
          defaultHeaderBg === "#22d3ee" ||
          defaultHeaderBg === "#34d399" ||
          defaultHeaderBg === "#0891b2" ||
          defaultHeaderBg === "#059669" ||
          defaultHeaderBg === DEFAULT_LIGHT_LTM_HEADER_BG ||
          defaultHeaderBg === DEFAULT_LIGHT_OTM_HEADER_BG
        ) {
          defaultHeaderBg =
            category === "OTM" ? DEFAULT_LIGHT_OTM_HEADER_BG : DEFAULT_LIGHT_LTM_HEADER_BG;
        } else {
          defaultHeaderBg = softenTableColor(defaultHeaderBg);
        }

        const updatedSub = getFormattedSubTitle(table.subTitle || "", category);

        return {
          ...table,
          headers: targetHeaders,
          rows: migratedRows,
          columnColors: migratedColors,
          winnerRowColors: migratedWinnerRowColors,
          headerBgColor: defaultHeaderBg,
          subTitle: updatedSub,
        };
      });
    });
  }, [category]);

  // ----------------------------------------------------
  // Interactive Multi-Table State Modifiers
  // ----------------------------------------------------

  // Add new blank table blocks
  const addPwdTableBlock = () => {
    setTablesList((prev) => {
      if (prev.length >= 1) return prev;

      const targetHeaders = HEADERS_MAP[category] || HEADERS_MAP.LTM;
      const initialLastDateColIdx = getLastDateColIdx(targetHeaders);
      const initialRow = targetHeaders.map((hdr, idx) => {
        const normHdr = hdr.toUpperCase().replace(/\./g, "");
        if (normHdr === "SLNO") return "1";
        if (idx === initialLastDateColIdx && lastDate) {
          return /\d{1,2}:\d{2}/.test(lastDate)
            ? lastDate
            : `${lastDate} ${getCurrentDhakaTime12h()}`;
        }
        if (
          hdr.toLowerCase().includes("method") ||
          hdr.toLowerCase().includes("matho")
        ) {
          if (category === "OTM") return "OTM";
          if (category === "LTM") return "LTM";
          if (category === "LOTTERY_PENDING") return "Lottery Pending";
          if (category === "LOTTERY_RESULT") return "Lottery Result";
          return category;
        }
        return "";
      });

      const initialColors = targetHeaders.map(() => "#ffffff");
      const defaultHeaderBg =
        category === "OTM" ? DEFAULT_LIGHT_OTM_HEADER_BG : DEFAULT_LIGHT_LTM_HEADER_BG;

      const cleanExistingSub = (subTitle || "")
        .replace(/\s*\(OTM\s+Method\)/gi, "")
        .replace(/\s*\(LTM\s+Method\)/gi, "")
        .trim();

      const matchedInitPayOrder =
        findOptionByDepartmentCode(title, payOrderOptions) ||
        findOptionByDepartmentCode(cleanExistingSub, payOrderOptions);

      return [
        ...prev,
        {
          id: "tbl-init",
          type: "pwd_ltm",
          officeName: title || "গণপূর্ত বিভাগ, পাবনা।",
          subTitle: subTitle || "",
          noticeDateBlock: publishDate || "",
          lastDateBlock: lastDate || "",
          lotteryDateBlock: "",
          payOrderTo:
            matchedInitPayOrder ||
            cleanExistingSub ||
            "Executive Engineer, Pabna PWD Division, Pabna",
          moreInfo:
            "Engr. Md. Shah Alom B.Sc. Engr.(Civil)\nMobile No: 01711-805086\nL M B Market 1st Floor, Pabna.\nWeb: www.egpbtc.com",
          bottomWarning: "ব্যাংক স্টেটমেন্ট অথবা ক্রেডিট কমিটমেন্ট দিতে হবে।",
          headers: targetHeaders,
          rows: [initialRow],
          columnColors: initialColors,
          winnerRowColors: ["#ffffff"],
          headerBgColor: defaultHeaderBg,
        },
      ];
    });
    setEnableTables(true);
  };

  const removeTableBlock = (tIdx: number) => {
    setTablesList(tablesList.filter((_, idx) => idx !== tIdx));
  };

  // Standard Table Operations
  const addColumn = (tIdx: number) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        return {
          ...t,
          headers: [...t.headers, `Column ${t.headers.length + 1}`],
          rows: t.rows.map((row: string[]) => [...row, ""]),
        };
      }),
    );
  };

  const removeColumn = (tIdx: number, cIdx: number) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        if (t.headers.length <= 1) return t;
        return {
          ...t,
          headers: t.headers.filter((_: string, i: number) => i !== cIdx),
          rows: t.rows.map((row: string[]) => row.filter((_, i) => i !== cIdx)),
        };
      }),
    );
  };

  const addRow = (tIdx: number) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        const newRow = Array(t.headers.length).fill("");

        // Auto-populate Schedule & BD Last Selling Date for all table types (Create & Edit)
        const lastDateColIdx = getLastDateColIdx(t.headers || []);
        if (lastDateColIdx !== -1 && newRow.length > lastDateColIdx) {
          const firstRowDate = (t.rows || [])
            .map((r: any) => (Array.isArray(r) ? (r[lastDateColIdx] || "").trim() : ""))
            .find(Boolean) || "";
          const baseDate = (lastDate || t.lastDateBlock || "").trim();
          if (baseDate) {
            const timeMatch = firstRowDate.match(
              /\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?\b/i,
            );
            const timePart = timeMatch
              ? timeMatch[0]
              : getCurrentDhakaTime12h();
            newRow[lastDateColIdx] = /\d{1,2}:\d{2}/.test(baseDate)
              ? baseDate
              : `${baseDate} ${timePart}`;
          } else if (firstRowDate) {
            newRow[lastDateColIdx] = firstRowDate;
          }
        }

        // Auto-populate Type of Method based on category
        const methodColIdx = (t.headers || []).findIndex((h: string) => {
          const lower = (h || "").toLowerCase();
          return lower.includes("method") || lower.includes("matho");
        });
        if (methodColIdx !== -1 && newRow.length > methodColIdx) {
          if (category === "OTM") newRow[methodColIdx] = "OTM";
          else if (category === "LTM") newRow[methodColIdx] = "LTM";
          else if (category === "LOTTERY_PENDING") newRow[methodColIdx] = "Lottery Pending";
          else if (category === "LOTTERY_RESULT") newRow[methodColIdx] = "Lottery Result";
          else newRow[methodColIdx] = category;
        }

        // Auto-populate Location from table's workLocation if selected
        const locColIdx = (t.headers || []).findIndex((h: string) => {
          const lower = (h || "").toLowerCase();
          return (
            lower.includes("location") ||
            lower.includes("লোকেশন") ||
            lower.includes("স্থান")
          );
        });
        if (locColIdx !== -1 && newRow.length > locColIdx && t.workLocation) {
          newRow[locColIdx] = t.workLocation;
        }

        return {
          ...t,
          rows: [...t.rows, newRow],
          winnerRowColors: [
            ...(t.rows || []).map(
              (_: any, ri: number) => t.winnerRowColors?.[ri] || "#ffffff",
            ),
            "#ffffff",
          ],
        };
      }),
    );
  };

  const removeRow = (tIdx: number, rIdx: number) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        if (t.rows.length <= 1) return t;
        return {
          ...t,
          rows: t.rows.filter((_: string[], i: number) => i !== rIdx),
          winnerRowColors: (t.rows || [])
            .map((_: any, ri: number) => t.winnerRowColors?.[ri] || "#ffffff")
            .filter((_: string, i: number) => i !== rIdx),
        };
      }),
    );
  };

  const handleHeaderChange = (tIdx: number, colIndex: number, val: string) => {
    const cleanVal = autoConvertBijoy(val);
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        const updated = [...t.headers];
        updated[colIndex] = cleanVal;
        return { ...t, headers: updated };
      }),
    );
  };

  const handleCellChange = (
    tIdx: number,
    rowIndex: number,
    colIndex: number,
    val: string,
  ) => {
    const convertedVal = autoConvertBijoy(val);
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;

        let formattedVal = convertedVal;
        const hdr = t.headers[colIndex] || "";
        if (isCurrencyColumn(hdr)) {
          formattedVal = formatInputCurrency(
            convertedVal,
            !isWholeTakaOnlyColumn(hdr),
          );
        } else {
          formattedVal = stripPointZeroZero(convertedVal);
        }

        const updated = [...t.rows];
        updated[rowIndex] = [...updated[rowIndex]];
        updated[rowIndex][colIndex] = formattedVal;

        const normHdr = hdr.toLowerCase().trim();
        const isLocationCol =
          normHdr.includes("location") ||
          normHdr.includes("লোকেশন") ||
          normHdr.includes("স্থান");

        return {
          ...t,
          rows: updated,
          ...(isLocationCol ? { workLocation: formattedVal } : {}),
        };
      }),
    );
  };

  const handleColumnColorChange = (
    tIdx: number,
    colIdx: number,
    color: string,
  ) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        const hdr = (t.headers?.[colIdx] || "").toLowerCase();
        if (hdr.includes("winner")) {
          return {
            ...t,
            winnerRowColors: (t.rows || []).map(() => color),
          };
        }
        const updatedColors = [...(t.columnColors || [])];
        while (updatedColors.length < t.headers.length) {
          updatedColors.push("#ffffff");
        }
        updatedColors[colIdx] = color;
        return { ...t, columnColors: updatedColors };
      }),
    );
  };

  const handleWinnerRowColorChange = (
    tIdx: number,
    rowIdx: number,
    color: string,
  ) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        const nextColors = (t.rows || []).map((_: any, ri: number) =>
          ri === rowIdx ? color : t.winnerRowColors?.[ri] || "#ffffff",
        );
        return { ...t, winnerRowColors: nextColors };
      }),
    );
  };

  // PWD LTM Template Operations
  const addPwdRow = (tIdx: number) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        return {
          ...t,
          rows: [
            ...t.rows,
            {
              tenderId: "",
              description: "",
              location: "",
              appCost: "",
              solvency: "",
              security: "",
              docFees: "",
              lastDateTime: "",
            },
          ],
        };
      }),
    );
  };

  const removePwdRow = (tIdx: number, rIdx: number) => {
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        if (t.rows.length <= 1) return t;
        return {
          ...t,
          rows: t.rows.filter((_: any, i: number) => i !== rIdx),
        };
      }),
    );
  };

  const handlePwdRowChange = (
    tIdx: number,
    rIdx: number,
    field: string,
    val: string,
  ) => {
    const cleanVal = autoConvertBijoy(val);
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        const updatedRows = t.rows.map((row: any, i: number) =>
          i === rIdx ? { ...row, [field]: cleanVal } : row,
        );
        return { ...t, rows: updatedRows };
      }),
    );
  };

  const handlePwdFieldChange = (tIdx: number, field: string, val: string) => {
    const cleanVal = autoConvertBijoy(val);
    setTablesList((prev) =>
      prev.map((t, idx) => {
        if (idx !== tIdx) return t;
        return { ...t, [field]: cleanVal };
      }),
    );
  };

  const flatpickrBindKey = tablesList
    .map(
      (t) =>
        `${t.id}:${(t.headers || []).join(",")}:${Array.isArray(t.rows) ? t.rows.length : 0}`,
    )
    .join("|");

  // Re-initialize and bind Flatpickr to table inputs dynamically (cleaning up any non-date inputs)
  useEffect(() => {
    // Always destroy any stale Flatpickr instance attached to non-date table inputs (e.g. Document Price. Tk)
    document
      .querySelectorAll(".studio-table input")
      .forEach((el: any) => {
        if (
          el._flatpickr &&
          !el.classList.contains("flatpickr-date-field") &&
          !el.classList.contains("flatpickr-datetime-field")
        ) {
          el._flatpickr.destroy();
        }
      });

    const boundEls: any[] = [];

    if ((window as any).flatpickr) {
      // 1. Standard custom columns datepicker binding
      const dateFields = document.querySelectorAll(".flatpickr-date-field");
      dateFields.forEach((el: any) => {
        if (el._flatpickr) {
          el._flatpickr.destroy();
        }
        (window as any).flatpickr(el, {
          dateFormat: "d-m-Y",
          allowInput: true,
          onChange: (selectedDates: any, dateStr: string, instance: any) => {
            const el = instance.element;
            const tIdxAttr = el.getAttribute("data-tidx");
            const rIdxAttr = el.getAttribute("data-ridx");
            const cIdxAttr = el.getAttribute("data-cidx");
            const fieldAttr = el.getAttribute("data-field");

            if (tIdxAttr !== null) {
              const tIdx = parseInt(tIdxAttr);
              if (rIdxAttr !== null && cIdxAttr !== null) {
                handleCellChange(
                  tIdx,
                  parseInt(rIdxAttr),
                  parseInt(cIdxAttr),
                  dateStr,
                );
              } else if (fieldAttr !== null) {
                handlePwdFieldChange(tIdx, fieldAttr, dateStr);
              }
            }
          },
        });
        boundEls.push(el);
      });

      // 2. Table cells & PWD rows date-time calendar picker binding
      const datetimeFields = document.querySelectorAll(
        ".flatpickr-datetime-field",
      );
      datetimeFields.forEach((el: any) => {
        if (el._flatpickr) {
          el._flatpickr.destroy();
        }
        (window as any).flatpickr(el, {
          enableTime: true,
          dateFormat: "d-m-Y h:i K",
          defaultHour: 17,
          defaultMinute: 0,
          allowInput: true,
          onChange: (selectedDates: any, dateStr: string, instance: any) => {
            const el = instance.element;
            const tIdxAttr = el.getAttribute("data-tidx");
            const rIdxAttr = el.getAttribute("data-ridx");
            const cIdxAttr = el.getAttribute("data-cidx");
            const fieldAttr = el.getAttribute("data-field");

            if (tIdxAttr !== null && rIdxAttr !== null) {
              if (cIdxAttr !== null) {
                handleCellChange(
                  parseInt(tIdxAttr),
                  parseInt(rIdxAttr),
                  parseInt(cIdxAttr),
                  dateStr,
                );
              } else if (fieldAttr !== null) {
                handlePwdRowChange(
                  parseInt(tIdxAttr),
                  parseInt(rIdxAttr),
                  fieldAttr,
                  dateStr,
                );
              }
            }
          },
        });
        boundEls.push(el);
      });
    }

    return () => {
      boundEls.forEach((el) => {
        if (el._flatpickr) {
          el._flatpickr.destroy();
        }
      });
    };
  }, [flatpickrBindKey, enableTables, flatpickrReady]);

  // ----------------------------------------------------
  // Form Submission
  // ----------------------------------------------------
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
    forceStatus?: string,
    overridePublishDate?: string,
  ) => {
    if (e) e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      // Validation checks
      if (
        !enableFile &&
        !enableText &&
        (!enableTables || tablesList.length === 0)
      ) {
        setErrorMessage(
          "Please enable and configure at least one notice module (Attachment, Text Description, or Tables).",
        );
        setLoading(false);
        return;
      }

      const formEl = formRef.current;
      if (!formEl) {
        setErrorMessage("Notice form element not found.");
        setLoading(false);
        return;
      }

      const formData = new FormData(formEl);

      // Parse publish date: use overridePublishDate if scheduling, otherwise get from form field
      if (overridePublishDate !== undefined) {
        const publishDateObj = parseDateTimeDmyToDate(overridePublishDate);
        if (publishDateObj) {
          formData.set("publishDate", publishDateObj.toISOString());
        } else {
          formData.set("publishDate", "");
        }
      } else {
        const formPublishDate = formData.get("publishDate") as string;
        const publishDateObj = parseDateTimeDmyToDate(formPublishDate);
        const now = new Date();
        if (publishDateObj) {
          // On immediate publish (not Schedule), clamp any slight future clock skew so the notice is live right away
          const effectivePublishDate =
            (forceStatus || status) === "active" && publishDateObj > now
              ? now
              : publishDateObj;
          formData.set("publishDate", effectivePublishDate.toISOString());
        } else {
          formData.set("publishDate", now.toISOString());
        }
      }

      const rawLastDateStr = ((formData.get("lastDate") as string) || "").trim();
      const lastDateObj = parseDateTimeDmyToDate(rawLastDateStr);
      if (rawLastDateStr && lastDateObj) {
        const normalizedLastDateStr = /\d{1,2}:\d{2}/.test(rawLastDateStr)
          ? rawLastDateStr
          : `${rawLastDateStr} ${DEFAULT_SUBMISSION_TIME}`;
        formData.set("lastDate", normalizedLastDateStr);
      } else {
        formData.set("lastDate", "");
      }

      // lotteryDate: skip for Rich Description notices (no connection to lottery)
      const lotteryDateStr =
        !isRichDescriptionOnly &&
        (category === "LOTTERY_RESULT" ||
          category === "LOTTERY_PENDING" ||
          category === "OTM" ||
          category === "LTM")
          ? (formData.get("lotteryDate") as string)
          : "";
      const lotteryDateObj = parseDateTimeDmyToDate(lotteryDateStr);
      if (lotteryDateObj) {
        formData.set("lotteryDate", lotteryDateObj.toISOString());
      } else {
        formData.set("lotteryDate", "");
      }

      // Check if Lottery Date is before Last Date of Submission
      if (lastDateObj && lotteryDateObj) {
        // Compare date strings (YYYY-MM-DD format) in local time
        const lastDateDateStr = `${lastDateObj.getFullYear()}-${String(lastDateObj.getMonth() + 1).padStart(2, "0")}-${String(lastDateObj.getDate()).padStart(2, "0")}`;
        const lotteryDateDateStr = `${lotteryDateObj.getFullYear()}-${String(lotteryDateObj.getMonth() + 1).padStart(2, "0")}-${String(lotteryDateObj.getDate()).padStart(2, "0")}`;

        if (lotteryDateDateStr < lastDateDateStr) {
          setErrorMessage(
            "Lottery Date cannot be before the Last Date of submission.",
          );
          setLoading(false);
          return;
        }
      }

      // Add additional attributes manually
      // Staff users cannot publish/schedule drafts or set LOTTERY_RESULT category
      const requestedStatus = forceStatus || status;
      const effectiveStatus =
        isStaffUser && (!isEdit || notice?.status !== "active")
          ? "inactive"
          : requestedStatus;
      formData.append("year", year);
      const effectiveCategory =
        enableText && !enableFile && !enableTables && category === "OTM"
          ? "LTM"
          : category;
      formData.append("category", effectiveCategory);
      formData.append("status", effectiveStatus);

      // Save combinable attachments or fallbacks
      if (!enableFile) {
        formData.set("file", ""); // Clear file
        formData.append("clearFile", "true");
      } else if (selectedFile) {
        formData.set("file", selectedFile);
      }

      if (enableText) {
        formData.append("content", autoConvertBijoy(content));
      } else {
        formData.append("content", "");
      }

      const rawTitle = (formData.get("title") as string) || title;
      formData.set("title", autoConvertBijoy(rawTitle));

      if (enableTables && tablesList.length > 0) {
        // Automatically recalculate and format the SL No column values sequentially before saving
        const updatedTablesList = tablesList.map((table) => {
          const slIdx = (table.headers || []).findIndex((hdr: string) => {
            const lowerHdr = (hdr || "").toLowerCase().trim();
            return (
              lowerHdr === "sl.no" ||
              lowerHdr === "sl no" ||
              lowerHdr === "sl. no" ||
              lowerHdr === "sl"
            );
          });
          let updatedRows = table.rows;
          if (Array.isArray(table.rows)) {
            const lastDateColIdx = getLastDateColIdx(table.headers || []);
            const firstRowSellingDate =
              lastDateColIdx !== -1
                ? table.rows
                    .map((r: any) =>
                      Array.isArray(r) ? (r[lastDateColIdx] || "").trim() : "",
                    )
                    .find(Boolean) || ""
                : "";
            const baseLastDate = (lastDate || table.lastDateBlock || "").trim();
            const fallbackSellingDate = baseLastDate
              ? /\d{1,2}:\d{2}/.test(baseLastDate)
                ? baseLastDate
                : `${baseLastDate} ${getCurrentDhakaTime12h()}`
              : firstRowSellingDate;

            updatedRows = table.rows.map((row: any, rIdx: number) => {
              if (Array.isArray(row)) {
                const nextRow = row.map((cellVal: any, cIdx: number) => {
                  if (typeof cellVal !== "string") return cellVal;
                  const hdr = table.headers?.[cIdx] || "";
                  if (isCurrencyColumn(hdr)) {
                    return formatInputCurrency(cellVal, false);
                  }
                  return stripPointZeroZero(cellVal).replace(/(\d)\.0+(?=\s|$)/g, "$1");
                });
                if (slIdx !== -1) {
                  nextRow[slIdx] = (rIdx + 1).toString();
                }
                if (
                  lastDateColIdx !== -1 &&
                  nextRow.length > lastDateColIdx &&
                  !(nextRow[lastDateColIdx] || "").trim() &&
                  fallbackSellingDate
                ) {
                  nextRow[lastDateColIdx] = fallbackSellingDate;
                }
                return nextRow;
              }
              return row;
            });
          }
          if (table.payOrderTo && table.payOrderTo.trim()) {
            handleAddPayOrderOption(table.payOrderTo);
          }
          return {
            ...table,
            officeName: autoConvertBijoy(title),
            subTitle: autoConvertBijoy(subTitle),
            rows: updatedRows,
          };
        });

        const sanitizedTables = sanitizeBijoyDeep(updatedTablesList);
        const v3Tables = sanitizedTables.map((t: any, idx: number) => {
          const hasWinnerCol = (t.headers || []).some((h: string) =>
            (h || "").toUpperCase().replace(/\./g, "").includes("WINNER"),
          );
          const normalizedWinnerRowColors = hasWinnerCol
            ? (t.rows || []).map(
                (_: any, ri: number) => t.winnerRowColors?.[ri] || "#ffffff",
              )
            : undefined;
          const nextExtra: Record<string, any> = {
            ...(t.extra || {}),
            ...(normalizedWinnerRowColors
              ? { winnerRowColors: normalizedWinnerRowColors }
              : {}),
          };
          return rowsArrayToTableSpec({
            id: t.id || `tbl-${idx + 1}`,
            order: idx,
            tableTitle: autoConvertBijoy(t.officeName || title),
            tableSubtitle: autoConvertBijoy(t.subTitle || subTitle),
            officeName: autoConvertBijoy(t.officeName || title),
            subTitle: autoConvertBijoy(t.subTitle || subTitle),
            workLocation: t.workLocation,
            noticeDateBlock: t.noticeDateBlock,
            lastDateBlock: t.lastDateBlock,
            lotteryDateBlock: t.lotteryDateBlock,
            headers: t.headers || [],
            rows: t.rows || [],
            columnColors: t.columnColors,
            headerBgColor: t.headerBgColor,
            payOrderTo: t.payOrderTo,
            moreInfo: t.moreInfo,
            bottomWarning: t.bottomWarning,
            category,
            extra: Object.keys(nextExtra).length > 0 ? nextExtra : undefined,
          });
        });
        const v3Data: NoticeTableDataV3 = {
          version: "v3",
          tables: v3Tables,
        };
        const serializedData = serializeNoticeTableData(v3Data);
        formData.append("tableData", serializedData);
      } else {
        formData.append("tableData", "");
      }

      // Assign Primary Type descriptor based on active content for DB compatibility
      let primaryType = "TEXT";
      if (enableFile) primaryType = "FILE";
      else if (enableTables && tablesList.length > 0) primaryType = "TABLE";
      formData.append("type", primaryType);

      if (isEdit) {
        const isAutoResultPdf = notice.filePath && (notice.filePath.includes("-result.pdf") || notice.filePath.includes("-details.pdf"));
        formData.append("existingFilePath", isAutoResultPdf ? "" : (notice.filePath || ""));
        const res = await updateNotice(notice.id, formData);
        if (res.success) {
          setSuccessMessage(res.message);
          setTimeout(() => {
            router.push("/admin/egp-notices");
          }, 1500);
        } else {
          setErrorMessage(res.message);
        }
      } else {
        const res = await createNotice(formData);
        if (res.success) {
          setSuccessMessage(res.message);
          setTimeout(() => {
            router.push("/admin/egp-notices");
          }, 1500);
        } else {
          setErrorMessage(res.message);
        }
      }
    } catch (err: any) {
      console.error("Form submit error:", err);
      setErrorMessage(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleModalScheduleConfirm = async (
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    if (!modalScheduledDateOnly || !modalScheduledTimeOnly) {
      alert("অনুগ্রহ করে একটি তারিখ এবং একটি সময় সিলেক্ট করুন।");
      return;
    }

    const combinedDateTime = `${modalScheduledDateOnly} ${modalScheduledTimeOnly}`;
    setPublishDate(combinedDateTime);
    setShowScheduleModal(false);

    const fakeEvent = { preventDefault: () => { } } as any;
    handleSubmit(fakeEvent, "active", combinedDateTime);
  };

  // Dynamic Bangladesh Fiscal Year options (June/July cycle: 2024-2025, 2025-2026, 2026-2027, ...)
  const years = getFiscalYearOptions(new Date(), [year]);

  // LTM is default 1st option, OTM is 2nd option (Lottery Pending & Lottery Result removed)
  const categoryOptions = [
    { value: "LTM", label: "LTM" },
    { value: "OTM", label: "OTM" },
  ];

  const isOtmCategory = !isRichDescriptionOnly && category === "OTM";
  const activeCategoryTitleType: "ltm_title" | "otm_title" = isOtmCategory
    ? "otm_title"
    : "ltm_title";
  const activeTitleOptions = isRichDescriptionOnly
    ? richTitleOptions
    : isOtmCategory
      ? otmTitleOptions
      : ltmTitleOptions;
  const activeTitleCounts = isRichDescriptionOnly
    ? richTitleCounts
    : isOtmCategory
      ? otmTitleCounts
      : ltmTitleCounts;

  const handleCategoryChange = (nextCategory: string) => {
    if (nextCategory === category) return;
    setCategory(nextCategory);
    setShowTitleDropdown(false);
    setEditingTitleOption(null);
    setNewOptionInput("");
    if (!isEdit && title) {
      const nextList =
        nextCategory === "OTM" ? otmTitleOptions : ltmTitleOptions;
      if (!nextList.some((o) => o.toLowerCase() === title.trim().toLowerCase())) {
        setTitle("");
      }
    }
  };

  const handleSelectOrAddActiveTitle = (selectedTitle: string, isAddingNew: boolean) => {
    const cleanTitle = selectedTitle.trim();
    if (!cleanTitle) return;

    if (isRichDescriptionOnly) {
      if (isAddingNew) {
        handleAddRichTitleOption(cleanTitle);
      }
      setTitle(cleanTitle);
      setNewOptionInput("");
      setShowTitleDropdown(false);
      return;
    }

    if (isAddingNew) {
      handleAddCategoryTitleOption(activeCategoryTitleType, cleanTitle);
    }
    setTitle(cleanTitle);
    const matchedSubRaw =
      findOptionByDepartmentCode(cleanTitle, subTitleOptions) ||
      findOptionByDepartmentCode(cleanTitle, DEFAULT_SUBTITLE_OPTIONS) ||
      (() => {
        const mapped = TITLE_TO_SUBTITLE_MAP[cleanTitle];
        return mapped && subTitleOptions.includes(mapped) ? mapped : null;
      })();
    const formattedSub = matchedSubRaw
      ? getFormattedSubTitle(matchedSubRaw, category)
      : null;
    if (formattedSub) {
      setSubTitle(formattedSub);
    }
    const matchedPayOrder =
      findOptionByDepartmentCode(cleanTitle, payOrderOptions) ||
      (matchedSubRaw
        ? findOptionByDepartmentCode(matchedSubRaw, payOrderOptions) ||
          findOptionByDepartmentCode(cleanTitle, DEFAULT_PAY_ORDER_OPTIONS) ||
          matchedSubRaw
        : findOptionByDepartmentCode(cleanTitle, DEFAULT_PAY_ORDER_OPTIONS));
    setTablesList((prev) =>
      prev.map((t) => ({
        ...t,
        officeName: cleanTitle,
        ...(formattedSub ? { subTitle: formattedSub } : {}),
        ...(matchedPayOrder ? { payOrderTo: matchedPayOrder } : {}),
      })),
    );
    setNewOptionInput("");
    setShowTitleDropdown(false);
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="space-y-4 min-w-0 w-full overflow-hidden"
    >
      {/* Category-Based Excel Notice Entry Banner (Hidden in Rich Description mode) */}
      {!isRichDescriptionOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50/50 border border-emerald-200/80 rounded-xl shadow-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <FileSpreadsheet className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-2 leading-tight">
                <span>Category-Based Excel Notice Entry</span>
                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase">
                  2-Sheet Workbook
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                Download category template (OTM / LTM), fill Tender Data & Footer Details, and auto-populate the entire form.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCategoryExcelModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer border-0"
            title="Open Category-Based Excel Entry Modal"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-white" />
            <span>Category Excel Import</span>
          </button>
        </div>
      )}

      {/* Notice Basic Settings Grid: Compact 4-in-row-1 + 3-in-row-2 (or Rich Description Connected Fields Only) */}
      <div className="space-y-2.5 shrink-0">
        {isRichDescriptionOnly ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. Rich Description Title (Dedicated Live MySQL-Shared Presets) */}
            <div ref={dropdownRef} className="space-y-1 relative min-w-0">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block truncate">
                Rich Description Title
              </label>
              <div className="relative">
                <div
                  onClick={() => {
                    const nextOpen = !showTitleDropdown;
                    setShowTitleDropdown(nextOpen);
                    if (nextOpen) void fetchLatestSharedPresets(false);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] hover:border-slate-350 transition cursor-pointer flex justify-between items-center gap-2 shadow-xs min-h-[38px]"
                >
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    {title ? (
                      <>
                        <span className="truncate">{title}</span>
                        <span className="text-green-600 font-extrabold text-[10px] bg-green-50 px-1.5 py-0.5 rounded-full shrink-0">
                          ({activeTitleCounts[title] || 0})
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400 truncate">Select or Add Rich Title...</span>
                    )}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${showTitleDropdown ? "rotate-180" : ""}`}
                  />
                </div>
                <input type="hidden" name="title" value={title} required />
              </div>

              {showTitleDropdown && (
                <div className="absolute top-[100%] left-0 min-w-full sm:min-w-[340px] mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-55 overflow-hidden divide-y divide-slate-100 animate-scale-in">
                  <div
                    className="p-2.5 bg-slate-50 flex gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      value={newOptionInput}
                      onChange={(e) => setNewOptionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (newOptionInput.trim()) {
                            handleSelectOrAddActiveTitle(newOptionInput, true);
                          }
                        }
                      }}
                      placeholder="Type to search or add rich title..."
                      className="flex-1 bg-white border border-slate-250 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:border-[var(--primary-color)] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newOptionInput.trim()) {
                          handleSelectOrAddActiveTitle(newOptionInput, true);
                        }
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition border-0 cursor-pointer whitespace-nowrap active:scale-95"
                    >
                      Add
                    </button>
                  </div>

                  <div className="max-h-[220px] overflow-y-auto divide-y divide-slate-50">
                    {activeTitleOptions
                      .filter((opt) =>
                        opt.toLowerCase().includes(newOptionInput.toLowerCase()),
                      )
                      .map((opt) => {
                        const isEditingThis = editingTitleOption === opt;
                        return (
                          <div
                            key={opt}
                            onClick={() => {
                              if (isEditingThis) return;
                              handleSelectOrAddActiveTitle(opt, false);
                            }}
                            className="px-3 py-2 text-xs font-bold text-slate-700 hover:bg-green-50 hover:text-green-800 transition cursor-pointer flex items-center justify-between gap-2 group"
                          >
                            {isEditingThis ? (
                              <div
                                className="flex items-center gap-1.5 flex-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="text"
                                  value={editingTitleValue}
                                  autoFocus
                                  onChange={(e) => setEditingTitleValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      void handleSaveEditRichTitleOption(e, opt);
                                    } else if (e.key === "Escape") {
                                      e.stopPropagation();
                                      setEditingTitleOption(null);
                                      setEditingTitleValue("");
                                    }
                                  }}
                                  className="flex-1 bg-white border border-green-400 rounded-md px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:ring-1 focus:ring-green-500"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => void handleSaveEditRichTitleOption(e, opt)}
                                  className="bg-green-600 hover:bg-green-700 !text-white p-1 rounded-md border-0 cursor-pointer flex items-center justify-center shrink-0"
                                  title="Save"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingTitleOption(null);
                                    setEditingTitleValue("");
                                  }}
                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1 rounded-md border-0 cursor-pointer flex items-center justify-center shrink-0"
                                  title="Cancel"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="truncate flex items-center gap-2">
                                  <span className="truncate">{opt}</span>
                                  <span className="text-green-600 font-extrabold text-[10px] bg-green-50 px-1.5 py-0.5 rounded-full shrink-0">
                                    ({activeTitleCounts[opt] || 0})
                                  </span>
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingTitleOption(opt);
                                      setEditingTitleValue(opt);
                                    }}
                                    className="text-slate-400 hover:text-blue-600 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-blue-50"
                                    title="Edit Option"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteRichTitleOption(e, opt)}
                                    className="text-slate-400 hover:text-red-650 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-red-50"
                                    title="Delete Option"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}

                    {activeTitleOptions.filter((opt) =>
                      opt.toLowerCase().includes(newOptionInput.toLowerCase()),
                    ).length === 0 && (
                      <div className="px-3 py-3 text-xs text-slate-400 font-semibold italic text-center">
                        No saved rich titles yet. Type above and click Add!
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Tender Year (Connected to Rich Description Year column & filter) */}
            <CustomSelect
              label="Tender Year"
              value={year}
              onChange={setYear}
              options={years}
              isOpen={openSelect === "year"}
              onToggle={() => setOpenSelect(openSelect === "year" ? null : "year")}
            />

            {/* 3. Publish Date (Connected to Rich Description Publish Date) */}
            <div className="space-y-1 relative min-w-0">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 truncate">
                <Calendar className="w-3 h-3 text-slate-400 shrink-0" /> Publish Date
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="publishDate"
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                  placeholder="Select date..."
                  className="flatpickr-date bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 outline-none text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] focus:bg-white transition cursor-pointer w-full shadow-xs min-h-[38px]"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 4. Last Submission Date (Connected to Rich Description Last Date & Expiry) */}
            <div className="space-y-1 relative min-w-0">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 truncate">
                <Calendar className="w-3 h-3 text-slate-400 shrink-0" /> Last Submission Date
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="lastDate"
                  value={lastDate}
                  onChange={(e) => setLastDate(e.target.value)}
                  placeholder="DD-MM-YYYY 05:00 PM"
                  className="flatpickr-date bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 outline-none text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] focus:bg-white transition cursor-pointer w-full shadow-xs min-h-[38px]"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ROW 1: 4 Compact Fields (Notice Title, Notice Sub-Title, Notice Category, Tender Year) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div ref={dropdownRef} className="space-y-1 relative min-w-0">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 truncate">
                  <span>Notice Title</span>
                  <span
                    className={`text-[9.5px] font-extrabold px-1.5 py-0.2 rounded-full ${
                      isOtmCategory
                        ? "bg-teal-50 text-teal-700 border border-teal-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {isOtmCategory ? "OTM" : "LTM"}
                  </span>
                </label>
                <div className="relative">
                  <div
                    onClick={() => {
                      const nextOpen = !showTitleDropdown;
                      setShowTitleDropdown(nextOpen);
                      if (nextOpen) void fetchLatestSharedPresets(false);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] hover:border-slate-350 transition cursor-pointer flex justify-between items-center gap-2 shadow-xs min-h-[38px]"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      {title ? (
                        <>
                          <span className="truncate">{title}</span>
                          <span className="text-green-600 font-extrabold text-[10px] bg-green-50 px-1.5 py-0.5 rounded-full shrink-0">
                            ({activeTitleCounts[title] || 0})
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400 truncate">
                          {isOtmCategory
                            ? "Select OTM Notice Title..."
                            : "Select LTM Notice Title..."}
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${showTitleDropdown ? "rotate-180" : ""}`}
                    />
                  </div>
                  <input type="hidden" name="title" value={title} required />
                </div>

                {showTitleDropdown && (
                  <div className="absolute top-[100%] left-0 min-w-full sm:min-w-[340px] mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-55 overflow-hidden divide-y divide-slate-100 animate-scale-in">
                    {/* Add New Option Input Field Inside the Dropdown */}
                    <div
                      className="p-2.5 bg-slate-50 flex gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={newOptionInput}
                        onChange={(e) => setNewOptionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (newOptionInput.trim()) {
                              handleSelectOrAddActiveTitle(newOptionInput, true);
                            }
                          }
                        }}
                        placeholder={
                          isOtmCategory
                            ? "Search or add OTM title..."
                            : "Search or add LTM title..."
                        }
                        className="flex-1 bg-white border border-slate-250 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:border-[var(--primary-color)] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newOptionInput.trim()) {
                            handleSelectOrAddActiveTitle(newOptionInput, true);
                          }
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition border-0 cursor-pointer whitespace-nowrap active:scale-95"
                      >
                        Add
                      </button>
                    </div>

                    {/* Options List (Strictly LTM or OTM based on selected Notice Category) */}
                    <div className="max-h-[220px] overflow-y-auto divide-y divide-slate-50">
                      {activeTitleOptions
                        .filter((opt) =>
                          opt.toLowerCase().includes(newOptionInput.toLowerCase()),
                        )
                        .map((opt) => {
                          const isEditingThis = editingTitleOption === opt;
                          return (
                            <div
                              key={opt}
                              onClick={() => {
                                if (isEditingThis) return;
                                handleSelectOrAddActiveTitle(opt, false);
                              }}
                              className="px-3 py-2 text-xs font-bold text-slate-700 hover:bg-green-50 hover:text-green-800 transition cursor-pointer flex items-center justify-between gap-2 group"
                            >
                              {isEditingThis ? (
                                <div
                                  className="flex items-center gap-1.5 flex-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="text"
                                    value={editingTitleValue}
                                    autoFocus
                                    onChange={(e) => setEditingTitleValue(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        void handleSaveEditCategoryTitleOption(
                                          activeCategoryTitleType,
                                          e,
                                          opt,
                                        );
                                      } else if (e.key === "Escape") {
                                        e.stopPropagation();
                                        setEditingTitleOption(null);
                                        setEditingTitleValue("");
                                      }
                                    }}
                                    className="flex-1 bg-white border border-green-400 rounded-md px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:ring-1 focus:ring-green-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      void handleSaveEditCategoryTitleOption(
                                        activeCategoryTitleType,
                                        e,
                                        opt,
                                      )
                                    }
                                    className="bg-green-600 hover:bg-green-700 !text-white p-1 rounded-md border-0 cursor-pointer flex items-center justify-center shrink-0"
                                    title="Save"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingTitleOption(null);
                                      setEditingTitleValue("");
                                    }}
                                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1 rounded-md border-0 cursor-pointer flex items-center justify-center shrink-0"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <span className="truncate flex items-center gap-2">
                                    <span className="truncate">{opt}</span>
                                    <span className="text-green-600 font-extrabold text-[10px] bg-green-50 px-1.5 py-0.5 rounded-full shrink-0">
                                      ({activeTitleCounts[opt] || 0})
                                    </span>
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingTitleOption(opt);
                                        setEditingTitleValue(opt);
                                      }}
                                      className="text-slate-400 hover:text-blue-600 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-blue-50"
                                      title="Edit Option"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        handleDeleteCategoryTitleOption(
                                          activeCategoryTitleType,
                                          e,
                                          opt,
                                        )
                                      }
                                      className="text-slate-400 hover:text-red-650 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-red-50"
                                      title="Delete Option"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}

                      {activeTitleOptions.filter((opt) =>
                        opt.toLowerCase().includes(newOptionInput.toLowerCase()),
                      ).length === 0 && (
                        <div className="px-3 py-3 text-xs text-slate-400 font-semibold italic text-center">
                          No matching {isOtmCategory ? "OTM" : "LTM"} titles. Type above and click Add!
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div
                ref={subTitleDropdownRef}
                className="space-y-1 relative min-w-0"
              >
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block truncate">
                  Notice Sub-Title (Optional)
                </label>
                <div className="relative">
                  <div
                    onClick={() => {
                      const nextOpen = !showSubTitleDropdown;
                      setShowSubTitleDropdown(nextOpen);
                      if (nextOpen) void fetchLatestSharedPresets(false);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] hover:border-slate-350 transition cursor-pointer flex justify-between items-center gap-2 shadow-xs min-h-[38px]"
                  >
                    <span className="truncate">
                      {subTitle ? subTitle : <span className="text-slate-400">Select Sub-Title...</span>}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${showSubTitleDropdown ? "rotate-180" : ""}`}
                    />
                  </div>
                  <input type="hidden" name="subTitle" value={subTitle} />
                </div>

                {showSubTitleDropdown && (
                  <div className="absolute top-[100%] left-0 sm:right-0 sm:left-auto lg:left-0 lg:right-auto min-w-full sm:min-w-[340px] mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-55 overflow-hidden divide-y divide-slate-100 animate-scale-in">
                    {/* Add New Option Input Field Inside the Dropdown */}
                    <div
                      className="p-2.5 bg-slate-50 flex gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={newSubTitleInput}
                        onChange={(e) => setNewSubTitleInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (newSubTitleInput.trim()) {
                              const rawSub = newSubTitleInput.trim();
                              const formatted = getFormattedSubTitle(rawSub, category);
                              const matchedPayOrder =
                                findOptionByDepartmentCode(rawSub, payOrderOptions) ||
                                findOptionByDepartmentCode(rawSub, DEFAULT_PAY_ORDER_OPTIONS);
                              handleAddSubTitleOption(rawSub);
                              setSubTitle(formatted);
                              setTablesList((prev) =>
                                prev.map((t) => ({
                                  ...t,
                                  subTitle: formatted,
                                  payOrderTo: matchedPayOrder || rawSub,
                                })),
                              );
                              setNewSubTitleInput("");
                              setShowSubTitleDropdown(false);
                            }
                          }
                        }}
                        placeholder="Type to search or add subtitle..."
                        className="flex-1 bg-white border border-slate-250 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:border-[var(--primary-color)] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newSubTitleInput.trim()) {
                            const rawSub = newSubTitleInput.trim();
                            const formatted = getFormattedSubTitle(rawSub, category);
                            const matchedPayOrder =
                              findOptionByDepartmentCode(rawSub, payOrderOptions) ||
                              findOptionByDepartmentCode(rawSub, DEFAULT_PAY_ORDER_OPTIONS);
                            handleAddSubTitleOption(rawSub);
                            setSubTitle(formatted);
                            setTablesList((prev) =>
                              prev.map((t) => ({
                                ...t,
                                subTitle: formatted,
                                payOrderTo: matchedPayOrder || rawSub,
                              })),
                            );
                            setNewSubTitleInput("");
                            setShowSubTitleDropdown(false);
                          }
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition border-0 cursor-pointer whitespace-nowrap active:scale-95"
                      >
                        Add
                      </button>
                    </div>

                    {/* Options List */}
                    <div className="max-h-[220px] overflow-y-auto divide-y divide-slate-50">
                      {subTitleOptions
                        .filter((opt) =>
                          opt.toLowerCase().includes(newSubTitleInput.toLowerCase()),
                        )
                        .map((opt) => {
                          const isEditingThis = editingSubTitleOption === opt;
                          return (
                            <div
                              key={opt}
                              onClick={() => {
                                if (isEditingThis) return;
                                const formatted = getFormattedSubTitle(opt, category);
                                const matchedPayOrder =
                                  findOptionByDepartmentCode(opt, payOrderOptions) ||
                                  findOptionByDepartmentCode(opt, DEFAULT_PAY_ORDER_OPTIONS);
                                setSubTitle(formatted);
                                setTablesList((prev) =>
                                  prev.map((t) => ({
                                    ...t,
                                    subTitle: formatted,
                                    payOrderTo: matchedPayOrder || opt,
                                  })),
                                );
                                setShowSubTitleDropdown(false);
                              }}
                              className="px-3 py-2 text-xs font-bold text-slate-700 hover:bg-green-50 hover:text-green-800 transition cursor-pointer flex items-center justify-between gap-2 group"
                            >
                              {isEditingThis ? (
                                <div
                                  className="flex items-center gap-1.5 flex-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="text"
                                    value={editingSubTitleValue}
                                    autoFocus
                                    onChange={(e) => setEditingSubTitleValue(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        void handleSaveEditSubTitleOption(e, opt);
                                      } else if (e.key === "Escape") {
                                        e.stopPropagation();
                                        setEditingSubTitleOption(null);
                                        setEditingSubTitleValue("");
                                      }
                                    }}
                                    className="flex-1 bg-white border border-green-400 rounded-md px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:ring-1 focus:ring-green-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) => void handleSaveEditSubTitleOption(e, opt)}
                                    className="bg-green-600 hover:bg-green-700 !text-white p-1 rounded-md border-0 cursor-pointer flex items-center justify-center shrink-0"
                                    title="Save"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingSubTitleOption(null);
                                      setEditingSubTitleValue("");
                                    }}
                                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1 rounded-md border-0 cursor-pointer flex items-center justify-center shrink-0"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <span className="truncate">{opt}</span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingSubTitleOption(opt);
                                        setEditingSubTitleValue(opt);
                                      }}
                                      className="text-slate-400 hover:text-blue-600 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-blue-50"
                                      title="Edit Option"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDeleteSubTitleOption(e, opt)}
                                      className="text-slate-400 hover:text-red-650 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-red-50"
                                      title="Delete Option"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}

                      {subTitleOptions.filter((opt) =>
                        opt.toLowerCase().includes(newSubTitleInput.toLowerCase()),
                      ).length === 0 && (
                        <div className="px-3 py-3 text-xs text-slate-400 font-semibold italic text-center">
                          No matching options. Type above and click Add!
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <CustomSelect
                label="Notice Category"
                value={category}
                onChange={handleCategoryChange}
                options={categoryOptions}
                isOpen={openSelect === "category"}
                onToggle={() =>
                  setOpenSelect(openSelect === "category" ? null : "category")
                }
              />

              <CustomSelect
                label="Tender Year"
                value={year}
                onChange={setYear}
                options={years}
                isOpen={openSelect === "year"}
                onToggle={() => setOpenSelect(openSelect === "year" ? null : "year")}
              />
            </div>

            {/* ROW 2: 3 Compact Fields (Publish Date, Last Submission Date, Lottery Date) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1 relative min-w-0">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 truncate">
                  <Calendar className="w-3 h-3 text-slate-400 shrink-0" /> Publish Date
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="publishDate"
                    value={publishDate}
                    onChange={(e) => setPublishDate(e.target.value)}
                    placeholder="Select date..."
                    className="flatpickr-date bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 outline-none text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] focus:bg-white transition cursor-pointer w-full shadow-xs min-h-[38px]"
                  />
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1 relative min-w-0">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 truncate">
                  <Calendar className="w-3 h-3 text-slate-400 shrink-0" /> Last Submission Date
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="lastDate"
                    value={lastDate}
                    onChange={(e) => setLastDate(e.target.value)}
                    placeholder="DD-MM-YYYY 05:00 PM"
                    className="flatpickr-date bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 outline-none text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] focus:bg-white transition cursor-pointer w-full shadow-xs min-h-[38px]"
                  />
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1 relative min-w-0">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 truncate">
                  <Calendar className="w-3 h-3 text-slate-400 shrink-0" /> Lottery Date
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="lotteryDate"
                    value={lotteryDate}
                    onChange={(e) => setLotteryDate(e.target.value)}
                    placeholder="Select date..."
                    className="flatpickr-date bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 outline-none text-xs sm:text-sm font-semibold focus:border-[var(--primary-color)] focus:bg-white transition cursor-pointer w-full shadow-xs min-h-[38px]"
                  />
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Combinable Sections Configuration Bar (Compact so Table stays high) */}
      <div className="border-t border-slate-100 pt-3">
        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
          Included Content Modules
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Tables Checkbox Switch */}
          <label
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition cursor-pointer shadow-xs select-none ${enableTables
              ? "bg-green-50/50 border-green-200 text-green-700 font-bold"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100/50"
              }`}
          >
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={enableTables}
                onChange={(e) => {
                  const val = e.target.checked;
                  setEnableTables(val);
                  if (val) {
                    setEnableFile(false);
                    setEnableText(false);
                    setShowTitleDropdown(false);
                    setEditingTitleOption(null);
                    setNewOptionInput("");
                    if (tablesList.length === 0) {
                      addPwdTableBlock();
                    }
                  }
                }}
                className="w-4 h-4 rounded text-green-600 focus:ring-green-500 border-slate-300 cursor-pointer accent-green-600"
              />
              <span className="text-xs uppercase tracking-wider">
                📊 Data Tables Studio
              </span>
            </div>
          </label>

          {/* File Checkbox Switch */}
          <label
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition cursor-pointer shadow-xs select-none ${enableFile
              ? "bg-green-50/50 border-green-200 text-green-700 font-bold"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100/50"
              }`}
          >
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={enableFile}
                onChange={(e) => {
                  const val = e.target.checked;
                  setEnableFile(val);
                  if (val) {
                    setEnableText(false);
                    setEnableTables(false);
                    setShowTitleDropdown(false);
                    setEditingTitleOption(null);
                    setNewOptionInput("");
                  }
                }}
                className="w-4 h-4 rounded text-green-600 focus:ring-green-500 border-slate-300 cursor-pointer accent-green-600"
              />
              <span className="text-xs uppercase tracking-wider">
                📎 Attach File
              </span>
            </div>
          </label>

          {/* Text Checkbox Switch */}
          <label
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition cursor-pointer shadow-xs select-none ${enableText
              ? "bg-green-50/50 border-green-200 text-green-700 font-bold"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100/50"
              }`}
          >
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={enableText}
                onChange={(e) => {
                  const val = e.target.checked;
                  setEnableText(val);
                  if (val) {
                    setEnableFile(false);
                    setEnableTables(false);
                    setCategory("LTM");
                    setShowTitleDropdown(false);
                    setShowSubTitleDropdown(false);
                    setEditingTitleOption(null);
                    setNewOptionInput("");
                    void fetchLatestSharedPresets(false);
                  }
                }}
                className="w-4 h-4 rounded text-green-600 focus:ring-green-500 border-slate-300 cursor-pointer accent-green-600"
              />
              <span className="text-xs uppercase tracking-wider">
                📝 Rich Description
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* MODULE 1: FILE ATTACHMENT */}
      {/* ---------------------------------------------------- */}
      {enableFile && (
        <div className="border-t border-slate-100 pt-6 animate-scale-in">
          <div className="flex items-center gap-2 mb-3">
            <FileUp className="w-5 h-5 text-[var(--primary-color)]" />
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Attachment Specifications
            </h3>
          </div>

          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center bg-slate-50 hover:bg-slate-100/50 transition-colors relative group">
            <input
              type="file"
              name="file"
              accept=".pdf,image/*"
              required={!isEdit || !notice.filePath}
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="space-y-3 pointer-events-none">
              <div className="w-12 h-12 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center mx-auto text-[var(--primary-color)] shadow-xs group-hover:scale-105 transition-transform">
                <FileUp className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold text-slate-700 text-sm">
                  {selectedFile
                    ? "File Selected Successfully!"
                    : "Click or Drag to Upload Notice File"}
                </p>
                <p className="text-slate-400 text-xs mt-1">
                  Accepts PDF documents and Images (PNG, JPG, JPEG) up to 10MB.
                </p>
              </div>
            </div>
          </div>

          {/* New Selected File Review Row */}
          {selectedFile && (
            <div className="bg-green-50/50 p-4 rounded-xl text-xs text-green-800 font-semibold border border-green-200 mt-4 flex items-center justify-between animate-scale-in">
              <div className="flex items-center gap-1.5 min-w-0">
                <span>📎 Selected File:</span>
                <span className="font-extrabold truncate text-green-700 max-w-[200px] sm:max-w-md">
                  {selectedFile.name}
                </span>
                <span className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.5 rounded font-extrabold">
                  {(selectedFile.size / 1024 / 1024).toFixed(2).replace(/\.00$/, "")} MB
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const isPdf =
                      selectedFile.type === "application/pdf" ||
                      selectedFile.name.toLowerCase().endsWith(".pdf");
                    setModalPreviewUrl(selectedFileUrl);
                    setModalPreviewType(isPdf ? "pdf" : "image");
                    setShowPreviewModal(true);
                  }}
                  className="bg-green-600 hover:bg-green-750 !text-white font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1 transition active:scale-95 text-[10px] uppercase cursor-pointer border-0"
                >
                  <Eye className="w-3.5 h-3.5 !text-white" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (
                      selectedFileUrl &&
                      selectedFileUrl.startsWith("blob:")
                    ) {
                      URL.revokeObjectURL(selectedFileUrl);
                    }
                    setSelectedFileUrl(null);
                    const fileInput = document.querySelector(
                      'input[type="file"]',
                    ) as HTMLInputElement;
                    if (fileInput) fileInput.value = "";
                  }}
                  className="bg-red-600 hover:bg-red-750 text-white font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1 transition active:scale-95 text-[10px] uppercase cursor-pointer border-0"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {/* Existing Document Review Row */}
          {isEdit && notice.filePath && !notice.filePath.includes("-result.pdf") && !notice.filePath.includes("-details.pdf") && !selectedFile && (
            <div className="bg-slate-100 p-4 rounded-xl text-xs text-slate-500 font-semibold border border-slate-200 mt-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <span>📎 Existing Attached Document:</span>
                <span className="text-[var(--primary-color)] font-bold truncate max-w-[200px] sm:max-w-md">
                  {notice.filePath.split("/").pop()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const resolved = resolveNoticeFileUrl(notice.filePath);
                  const isPdf = resolved.split("?")[0].toLowerCase().endsWith(".pdf");
                  setModalPreviewUrl(resolved);
                  setModalPreviewType(isPdf ? "pdf" : "image");
                  setShowPreviewModal(true);
                }}
                className="bg-green-600 hover:bg-green-700 !text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition active:scale-95 text-[10px] uppercase cursor-pointer border-0"
              >
                <Eye className="w-3.5 h-3.5 !text-white" /> Preview Document
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODULE 2: RICH TEXT DESCRIPTION */}
      {/* ---------------------------------------------------- */}
      {enableText && (
        <div className="border-t border-slate-100 pt-6 space-y-4 animate-scale-in">
          <div className="flex items-center gap-2">
            <FileTextIcon className="w-5 h-5 text-[var(--primary-color)]" />
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Rich Text Specification
            </h3>
          </div>

          <div className="space-y-2">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              required={enableText}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-800 focus:border-[var(--primary-color)] focus:bg-white focus:ring-1 focus:ring-[var(--primary-color)] outline-none transition text-sm font-semibold shadow-xs"
              placeholder="Enter complete notice details, guidelines, and terms here..."
            ></textarea>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODULE 3: MULTIPLE TABLES STUDIO */}
      {/* ---------------------------------------------------- */}
      {enableTables && (
        <div className="border-t border-slate-100 space-y-6 animate-scale-in min-w-0 w-full overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-slate-100 shrink-0">
            {/* Top Table Generators */}
            {tablesList.length === 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={addPwdTableBlock}
                  className="bg-green-600 hover:bg-green-750 !text-white px-5 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 active:scale-95 shadow-md hover:shadow-lg border-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4 !text-white" /> Add PWD LTM
                  Spreadsheet Table
                </button>
              </div>
            )}
          </div>

          {/* Renders tables list */}
          <div className="space-y-10 min-w-0 w-full overflow-hidden">
            {tablesList.map((table, tIdx) => {
              return (
                <div
                  key={table.id || tIdx}
                  data-table-index={tIdx}
                  className="space-y-6 relative min-w-0 w-full overflow-hidden transition duration-300"
                >
                  {/* Columns & Rows Controls */}
                  <div className="space-y-4 min-w-0 w-full overflow-hidden">
                    <div className="flex flex-col md:flex-row justify-between md:items-center border-b pb-2 border-slate-200 shrink-0 gap-3">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <TableIcon className="w-3.5 h-3.5 text-green-600" />{" "}
                        Spreadsheet Table #{tIdx + 1}
                      </span>

                      <div className="flex flex-wrap items-center gap-3">
                        {/* Print-Friendly Light Header BG Color Selector */}
                        <div className="flex items-center gap-1 mr-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                            BG:
                          </span>
                          {LIGHT_HEADER_BG_PRESETS.map((clr) => (
                            <button
                              key={clr.hex}
                              type="button"
                              onClick={() =>
                                handlePwdFieldChange(
                                  tIdx,
                                  "headerBgColor",
                                  clr.hex,
                                )
                              }
                              className={`w-5 h-5 rounded-md border transition transform hover:scale-110 active:scale-95 cursor-pointer ${softenTableColor(
                                table.headerBgColor,
                                category === "OTM"
                                  ? DEFAULT_LIGHT_OTM_HEADER_BG
                                  : DEFAULT_LIGHT_LTM_HEADER_BG
                              ) === clr.hex
                                ? "border-slate-800 ring-1 ring-slate-400"
                                : "border-slate-300"
                                }`}
                              style={{ backgroundColor: clr.hex }}
                              title={`Set header bg to ${clr.name}`}
                            />
                          ))}
                        </div>

                        {/* Add Column, Add Row, Delete Table Buttons */}
                        <button
                          type="button"
                          onClick={() => addColumn(tIdx)}
                          className="bg-slate-600 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 border-0 shadow-xs active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Column
                        </button>
                        <button
                          type="button"
                          onClick={() => addRow(tIdx)}
                          className="bg-[var(--primary-color)] hover:bg-green-700 !text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs cursor-pointer border-0"
                        >
                          <Plus className="w-3.5 h-3.5 !text-white" /> Row
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setImportTargetTableIdx(tIdx);
                            setClipboardData(null);
                            setIsExcelModalOpen(true);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 !text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer border-0 active:scale-95"
                          title="Import tender rows from Excel (.xlsx, .xls, .csv) or clipboard paste"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 !text-white" /> Import Excel
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCategoryExcelModal(true)}
                          className="bg-teal-600 hover:bg-teal-700 !text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer border-0 active:scale-95"
                          title="Import entire notice from category-specific 3-sheet Excel template"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 !text-white" /> Category Excel
                        </button>

                      </div>
                    </div>
                    {/* Table grid */}
                    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-inner max-h-[350px] bg-white">
                      <table className="w-full border-collapse text-left text-xs bg-white studio-table">
                        <thead
                          className="border-b border-slate-200 sticky top-0 font-bold"
                          style={{
                            backgroundColor: softenTableColor(
                              table.headerBgColor,
                              category === "OTM"
                                ? DEFAULT_LIGHT_OTM_HEADER_BG
                                : DEFAULT_LIGHT_LTM_HEADER_BG
                            ),
                          }}
                        >
                          <tr className="divide-x divide-slate-200">
                            <th
                              className={`p-1.5 w-10 min-w-[38px] text-center text-[10px] font-extrabold uppercase tracking-wider ${getHeaderTextColor(
                                softenTableColor(
                                  table.headerBgColor,
                                  category === "OTM"
                                    ? DEFAULT_LIGHT_OTM_HEADER_BG
                                    : DEFAULT_LIGHT_LTM_HEADER_BG
                                ),
                              ) === "text-white"
                                ? "text-white"
                                : "text-slate-800"
                                }`}
                              style={{
                                backgroundColor: softenTableColor(
                                  table.headerBgColor,
                                  category === "OTM"
                                    ? DEFAULT_LIGHT_OTM_HEADER_BG
                                    : DEFAULT_LIGHT_LTM_HEADER_BG
                                ),
                              }}
                            >
                              SL
                            </th>
                            {(table.headers || []).map(
                              (hdr: string, cIdx: number) => {
                                const lowerHdr = (hdr || "")
                                  .toLowerCase()
                                  .trim();
                                const isSlNo =
                                  lowerHdr === "sl.no" ||
                                  lowerHdr === "sl no" ||
                                  lowerHdr === "sl. no" ||
                                  lowerHdr === "sl";
                                if (isSlNo) return null;

                                const headerBg = softenTableColor(
                                  table.headerBgColor,
                                  category === "OTM"
                                    ? DEFAULT_LIGHT_OTM_HEADER_BG
                                    : DEFAULT_LIGHT_LTM_HEADER_BG
                                );
                                const minWidthValue = getColumnMinWidth(hdr);
                                const showLabel =
                                  parseInt(minWidthValue) >= 120;
                                return (
                                  <th
                                    key={cIdx}
                                    className={`p-1 ${getHeaderTextColor(headerBg)}`}
                                    style={{
                                      backgroundColor: headerBg,
                                      minWidth: minWidthValue,
                                    }}
                                  >
                                    <div className="flex flex-col gap-1">
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="text"
                                          required
                                          value={hdr}
                                          onChange={(e) =>
                                            handleHeaderChange(
                                              tIdx,
                                              cIdx,
                                              e.target.value,
                                            )
                                          }
                                          className="bg-white/85 border border-slate-250 font-extrabold text-black outline-none w-full focus:bg-white focus:ring-1 focus:ring-green-500 rounded-lg px-1 py-0.5 text-[10px]"
                                        />
                                        {(table.type === "pwd_ltm"
                                          ? table.headers.length > 9 &&
                                          cIdx === table.headers.length - 1
                                          : table.headers.length > 1 &&
                                          cIdx ===
                                          table.headers.length - 1) && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                removeColumn(tIdx, cIdx)
                                              }
                                              className="text-white hover:bg-red-750 bg-red-600 p-0.5 rounded-lg transition shrink-0 border-0 flex items-center justify-center cursor-pointer shadow-sm active:scale-95"
                                              title="Delete Column"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                      </div>

                                      {/* Column Cell Color Customizer */}
                                      <div className="flex items-center justify-between px-0.5 mt-0.5">
                                        {(() => {
                                          const isWinnerHeader = (hdr || "")
                                            .toLowerCase()
                                            .includes("winner");
                                          const presets = isWinnerHeader
                                            ? WINNER_ROW_BG_PRESETS
                                            : LIGHT_CELL_BG_PRESETS;
                                          return (
                                            <>
                                              <span
                                                className={`text-[9px] font-extrabold uppercase tracking-wider ${getHeaderTextColor(headerBg) === "text-white" ? "text-slate-200" : "text-slate-700"}`}
                                              >
                                                {isWinnerHeader ? "Row Color:" : "Cell Color:"}
                                              </span>
                                              <div className="flex gap-0.5 ml-auto">
                                                {presets.map((clr) => (
                                                  <button
                                                    key={clr.hex}
                                                    type="button"
                                                    onClick={() =>
                                                      handleColumnColorChange(
                                                        tIdx,
                                                        cIdx,
                                                        clr.hex,
                                                      )
                                                    }
                                                    className={`w-2.5 h-2.5 rounded-full border border-slate-400 transition transform hover:scale-120 active:scale-95 cursor-pointer ${!isWinnerHeader &&
                                                      softenTableColor(
                                                        table.columnColors?.[cIdx],
                                                        "#ffffff",
                                                        232,
                                                      ) === clr.hex
                                                      ? "ring-1 ring-slate-700"
                                                      : ""
                                                      }`}
                                                    style={{
                                                      backgroundColor: clr.hex,
                                                    }}
                                                    title={
                                                      isWinnerHeader
                                                        ? `Apply ${clr.name} to all winner rows`
                                                        : `Set cell background to ${clr.name}`
                                                    }
                                                  />
                                                ))}
                                              </div>
                                            </>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                  </th>
                                );
                              },
                            )}
                            <th
                              className={`p-1 w-8 text-center text-[10px] ${getHeaderTextColor(
                                softenTableColor(
                                  table.headerBgColor,
                                  category === "OTM"
                                    ? DEFAULT_LIGHT_OTM_HEADER_BG
                                    : DEFAULT_LIGHT_LTM_HEADER_BG
                                ),
                              ) === "text-white"
                                ? "text-white"
                                : "text-slate-700"
                                }`}
                              style={{
                                backgroundColor: softenTableColor(
                                  table.headerBgColor,
                                  category === "OTM"
                                    ? DEFAULT_LIGHT_OTM_HEADER_BG
                                    : DEFAULT_LIGHT_LTM_HEADER_BG
                                ),
                              }}
                            >
                              Del
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(table.rows || []).map(
                            (row: string[], rIdx: number) => (
                              <tr
                                key={rIdx}
                                className="hover:bg-slate-50/50 transition"
                              >
                                <td className="p-1.5 w-10 text-center font-extrabold text-slate-700 text-[11px] bg-slate-50/80 border-r border-slate-200 align-middle">
                                  {rIdx + 1}
                                </td>
                                {row.map((cell: string, cIdx: number) => {
                                  const headerName = (table.headers[cIdx] || "")
                                    .toLowerCase()
                                    .trim();
                                  const isSlNo =
                                    headerName === "sl.no" ||
                                    headerName === "sl no" ||
                                    headerName === "sl. no" ||
                                    headerName === "sl";
                                  if (isSlNo) return null;

                                  const isDateField =
                                    headerName.includes("date") ||
                                    headerName.includes("time") ||
                                    headerName.includes("তারিখ") ||
                                    headerName.includes("সময়");
                                  const lastDateColIdx = getLastDateColIdx(
                                    table.headers || [],
                                  );
                                  const isLastDateCol = cIdx === lastDateColIdx;
                                  const isWinnerCol =
                                    headerName.includes("winner");
                                  const rowWinnerBg =
                                    table.winnerRowColors?.[rIdx] || "#ffffff";
                                  const cellBg = isWinnerCol
                                    ? rowWinnerBg
                                    : table.columnColors?.[cIdx] || "#ffffff";
                                  return (
                                    <td
                                      key={cIdx}
                                      className={`p-1 border-r border-slate-200 transition-colors duration-250 ${
                                        isWinnerCol ? "align-top" : ""
                                      }`}
                                      style={{ backgroundColor: cellBg }}
                                    >
                                      {(() => {
                                        if (isWinnerCol) {
                                          return (
                                            <div className="space-y-1.5 py-0.5">
                                              <input
                                                type="text"
                                                data-tidx={tIdx}
                                                data-ridx={rIdx}
                                                data-cidx={cIdx}
                                                value={cell}
                                                onChange={(e) =>
                                                  handleCellChange(
                                                    tIdx,
                                                    rIdx,
                                                    cIdx,
                                                    e.target.value,
                                                  )
                                                }
                                                style={{
                                                  backgroundColor: rowWinnerBg,
                                                }}
                                                className="border border-slate-300/80 focus:border-emerald-500 outline-none w-full rounded-md px-2 py-1 font-bold text-slate-900 text-[11px]"
                                                placeholder="Type Winner..."
                                              />
                                              <div className="flex items-center gap-1 flex-wrap px-0.5">
                                                {WINNER_ROW_BG_PRESETS.map(
                                                  (preset) => {
                                                    const isActive =
                                                      rowWinnerBg.toLowerCase() ===
                                                      preset.hex.toLowerCase();
                                                    return (
                                                      <button
                                                        key={preset.hex}
                                                        type="button"
                                                        title={`Winner cell color: ${preset.name}`}
                                                        onClick={() =>
                                                          handleWinnerRowColorChange(
                                                            tIdx,
                                                            rIdx,
                                                            preset.hex,
                                                          )
                                                        }
                                                        style={{
                                                          backgroundColor:
                                                            preset.hex,
                                                          borderColor:
                                                            preset.swatchBorder,
                                                        }}
                                                        className={`w-3.5 h-3.5 rounded-full border cursor-pointer transition-transform ${
                                                          isActive
                                                            ? "ring-2 ring-slate-700 ring-offset-1 scale-110"
                                                            : "hover:scale-110"
                                                        }`}
                                                      />
                                                    );
                                                  },
                                                )}
                                              </div>
                                            </div>
                                          );
                                        }

                                        const isLocationCol =
                                          headerName.includes("location") ||
                                          headerName.includes("লোকেশন") ||
                                          headerName.includes("স্থান");
                                        if (isLocationCol) {
                                          return (
                                            <LocationAutocompleteInput
                                              value={cell}
                                              onChange={(val) =>
                                                handleCellChange(
                                                  tIdx,
                                                  rIdx,
                                                  cIdx,
                                                  val,
                                                )
                                              }
                                              className={`bg-white border border-slate-300 outline-none w-full focus:border-green-500 focus:ring-1 focus:ring-green-500 rounded-md px-1.5 py-1 font-semibold text-slate-800 text-[10px]`}
                                              placeholder="Type location..."
                                            />
                                          );
                                        }

                                        const isDescCol =
                                          headerName.includes("description") ||
                                          headerName.includes("works") ||
                                          headerName.includes("details") ||
                                          headerName.includes("বিবরণ") ||
                                          headerName.includes("work");

                                        if (isDescCol) {
                                          return (
                                            <textarea
                                              rows={1}
                                              data-tidx={tIdx}
                                              data-ridx={rIdx}
                                              data-cidx={cIdx}
                                              value={cell}
                                              onChange={(e) => {
                                                handleCellChange(
                                                  tIdx,
                                                  rIdx,
                                                  cIdx,
                                                  e.target.value,
                                                );
                                                e.target.style.height = "auto";
                                                e.target.style.height = `${e.target.scrollHeight}px`;
                                              }}
                                              ref={(el) => {
                                                if (el) {
                                                  el.style.height = "auto";
                                                  el.style.height = `${Math.max(28, el.scrollHeight)}px`;
                                                }
                                              }}
                                              className="bg-white border border-slate-300 outline-none w-full focus:border-green-500 focus:ring-1 focus:ring-green-500 rounded-md px-1.5 py-1 font-semibold text-slate-800 text-[10px] leading-snug resize-none overflow-hidden"
                                              placeholder="Enter description..."
                                            />
                                          );
                                        }

                                        return (
                                          <input
                                            key={`${cIdx}-${isLastDateCol || isDateField ? "dt" : "txt"}`}
                                            type="text"
                                            required
                                            data-tidx={tIdx}
                                            data-ridx={rIdx}
                                            data-cidx={cIdx}
                                            value={cell}
                                            onChange={(e) =>
                                              handleCellChange(
                                                tIdx,
                                                rIdx,
                                                cIdx,
                                                e.target.value,
                                              )
                                            }
                                            onBlur={(e) => {
                                              const hdr = table.headers[cIdx] || "";
                                              const cleaned = isCurrencyColumn(hdr)
                                                ? formatInputCurrency(e.target.value, false)
                                                : stripPointZeroZero(e.target.value)
                                                    .replace(/(\d)\.0+(?=\s|$)/g, "$1")
                                                    .replace(/(\d)\.(?=\s|$)/g, "$1");
                                              if (cleaned !== e.target.value) {
                                                handleCellChange(tIdx, rIdx, cIdx, cleaned);
                                              }
                                            }}
                                            className={`bg-white border border-slate-300 outline-none w-full focus:border-green-500 focus:ring-1 focus:ring-green-500 rounded-md px-1.5 py-1 font-semibold text-slate-800 text-[10px] ${
                                              isLastDateCol || isDateField
                                                ? "flatpickr-datetime-field cursor-pointer font-bold text-green-700"
                                                : ""
                                            }`}
                                            placeholder={
                                              isLastDateCol || isDateField
                                                ? "DD-MM-YYYY 05:00 PM"
                                                : ""
                                            }
                                          />
                                        );
                                      })()}
                                    </td>
                                  );
                                })}
                                <td className="p-1 text-center bg-slate-50/30">
                                  {table.rows.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeRow(tIdx, rIdx)}
                                      className="text-white hover:bg-red-750 bg-red-600 p-1 rounded-lg transition inline-flex items-center justify-center border-0 shadow-sm active:scale-95 cursor-pointer"
                                      title="Delete Row"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer Specifications Info */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 shrink-0 shadow-xs">
                    <div className="flex items-center gap-2 border-b pb-2 border-slate-150">
                      <Info className="w-4 h-4 text-green-600" />
                      <h4 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider">
                        Tender Table Footer Specification Details
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-1 payorder-dropdown-container relative">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                          <CreditCard className="w-3.5 h-3.5 text-slate-400" />{" "}
                          BD Pay Order To Info (Bangla / English)
                        </label>
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            value={table.payOrderTo || ""}
                            onFocus={() => {
                              setIsPayOrderMainFiltering(false);
                              setNewPayOrderOptionInput("");
                              setActivePayOrderDropdown(tIdx);
                            }}
                            onChange={(e) => {
                              payOrderDirtyRef.current = true;
                              setIsPayOrderMainFiltering(true);
                              setActivePayOrderDropdown(tIdx);
                              handlePwdFieldChange(
                                tIdx,
                                "payOrderTo",
                                e.target.value,
                              );
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                if (table.payOrderTo?.trim()) {
                                  handleAddPayOrderOption(table.payOrderTo);
                                  payOrderDirtyRef.current = false;
                                }
                                setIsPayOrderMainFiltering(false);
                                setActivePayOrderDropdown(null);
                              }
                            }}
                            onBlur={(e) => {
                              const nextFocused = e.relatedTarget as HTMLElement | null;
                              if (
                                nextFocused &&
                                nextFocused.closest(".payorder-dropdown-container")
                              ) {
                                return;
                              }
                              if (payOrderDirtyRef.current && table.payOrderTo?.trim()) {
                                handleAddPayOrderOption(table.payOrderTo);
                                payOrderDirtyRef.current = false;
                              }
                              setIsPayOrderMainFiltering(false);
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3.5 pr-9 py-2 text-slate-800 outline-none text-xs font-semibold focus:border-[var(--primary-color)] transition"
                            placeholder="Executive Engineer, Pabna PWD Division, Pabna"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setIsPayOrderMainFiltering(false);
                              setNewPayOrderOptionInput("");
                              setActivePayOrderDropdown(
                                activePayOrderDropdown === tIdx ? null : tIdx,
                              );
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition cursor-pointer bg-transparent border-0"
                            title="Search or select BD Pay Order To Info"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                activePayOrderDropdown === tIdx
                                  ? "rotate-180"
                                  : ""
                              }`}
                            />
                          </button>
                        </div>

                        {activePayOrderDropdown === tIdx && (() => {
                          const activeFilterQuery = newPayOrderOptionInput.trim()
                            ? newPayOrderOptionInput.trim().toLowerCase()
                            : isPayOrderMainFiltering
                              ? (table.payOrderTo || "").trim().toLowerCase()
                              : "";
                          const filteredPayOrderOptions = payOrderOptions.filter((opt) =>
                            opt.toLowerCase().includes(activeFilterQuery),
                          );
                          const currentTrimmedPayOrder = (table.payOrderTo || "").trim();
                          const canSaveCurrentMainValue =
                            currentTrimmedPayOrder.length > 0 &&
                            !payOrderOptions.includes(currentTrimmedPayOrder);

                          return (
                            <div
                              tabIndex={-1}
                              className="absolute top-[100%] left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-55 overflow-hidden divide-y divide-slate-100 animate-scale-in outline-none"
                            >
                              {/* Search & Add New Pay Order Option */}
                              <div
                                className="p-3 bg-slate-50 flex gap-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="text"
                                  value={newPayOrderOptionInput}
                                  onChange={(e) =>
                                    setNewPayOrderOptionInput(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      if (newPayOrderOptionInput.trim()) {
                                        const val = newPayOrderOptionInput.trim();
                                        handleAddPayOrderOption(val);
                                        payOrderDirtyRef.current = false;
                                        setIsPayOrderMainFiltering(false);
                                        handlePwdFieldChange(
                                          tIdx,
                                          "payOrderTo",
                                          val,
                                        );
                                        setNewPayOrderOptionInput("");
                                        setActivePayOrderDropdown(null);
                                      }
                                    }
                                  }}
                                  placeholder="Type to search or add BD Pay Order To..."
                                  className="flex-1 bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-xs font-semibold focus:border-[var(--primary-color)] outline-none text-slate-800"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const val =
                                      newPayOrderOptionInput.trim() ||
                                      (canSaveCurrentMainValue ? currentTrimmedPayOrder : "");
                                    if (val) {
                                      handleAddPayOrderOption(val);
                                      payOrderDirtyRef.current = false;
                                      setIsPayOrderMainFiltering(false);
                                      handlePwdFieldChange(
                                        tIdx,
                                        "payOrderTo",
                                        val,
                                      );
                                      setNewPayOrderOptionInput("");
                                      setActivePayOrderDropdown(null);
                                    }
                                  }}
                                  className="bg-green-600 hover:bg-green-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition border-0 cursor-pointer whitespace-nowrap active:scale-95"
                                >
                                  Add
                                </button>
                              </div>

                              {canSaveCurrentMainValue && (
                                <div
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    handleAddPayOrderOption(currentTrimmedPayOrder);
                                    payOrderDirtyRef.current = false;
                                    setIsPayOrderMainFiltering(false);
                                    setNewPayOrderOptionInput("");
                                    setActivePayOrderDropdown(null);
                                  }}
                                  className="px-3 py-2 bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-800 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition"
                                >
                                  <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span className="truncate">
                                    Save &quot;{currentTrimmedPayOrder}&quot; to dropdown
                                  </span>
                                </div>
                              )}

                              {/* Saved Options List */}
                              <div className="max-h-[200px] overflow-y-auto divide-y divide-slate-50">
                                {filteredPayOrderOptions.map((opt) => (
                                  <div
                                    key={opt}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      payOrderDirtyRef.current = false;
                                      setIsPayOrderMainFiltering(false);
                                      handlePwdFieldChange(
                                        tIdx,
                                        "payOrderTo",
                                        opt,
                                      );
                                      setNewPayOrderOptionInput("");
                                      setActivePayOrderDropdown(null);
                                    }}
                                    className={`px-3 py-2.5 text-xs font-bold transition cursor-pointer flex items-center justify-between group ${
                                      table.payOrderTo === opt
                                        ? "bg-green-50 text-green-800"
                                        : "text-slate-700 hover:bg-green-50 hover:text-green-800"
                                    }`}
                                  >
                                    <span className="truncate">{opt}</span>
                                    <button
                                      type="button"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={(e) =>
                                        handleDeletePayOrderOption(e, opt)
                                      }
                                      className="text-slate-400 hover:text-red-650 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-red-50"
                                      title="Delete Option"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}

                                {filteredPayOrderOptions.length === 0 && (
                                  <div className="px-3 py-3 text-xs text-slate-400 font-semibold italic text-center">
                                    No matching options. Type above and click Add!
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                          <Info className="w-3.5 h-3.5 text-slate-400" />{" "}
                          Contact Info / e-Tender Solutions (Fixed)
                        </label>
                        <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-500 text-xs font-semibold cursor-not-allowed select-none leading-relaxed whitespace-pre-line">
                          Engr. Md. Shah Alom B.Sc. Engr.(Civil){"\n"}Mobile No:
                          01711-805086{"\n"}L M B Market 1st Floor, Pabna.{"\n"}
                          Web: www.egpbtc.com
                        </div>
                        <p className="text-[9px] text-slate-400 italic flex items-center gap-1 mt-0.5">
                          <Info className="w-3 h-3" /> This field is fixed and
                          cannot be edited.
                        </p>
                      </div>

                      <div className="space-y-1 warning-dropdown-container relative">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 text-red-500 font-extrabold">
                          <AlertCircle className="w-3.5 h-3.5" /> Bottom Red
                          Warning Alert Info (Bangla / English)
                        </label>
                        <div className="relative">
                          <div
                            onClick={() =>
                              setActiveWarningDropdown(
                                activeWarningDropdown === tIdx ? null : tIdx,
                              )
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-red-650 text-xs font-bold focus:border-red-500 hover:border-slate-350 transition cursor-pointer flex justify-between items-center shadow-xs"
                          >
                            <span className="truncate">
                              {table.bottomWarning ||
                                "Select Warning Alert Info..."}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${activeWarningDropdown === tIdx
                                ? "rotate-180"
                                : ""
                                }`}
                            />
                          </div>
                        </div>

                        {activeWarningDropdown === tIdx && (
                          <div className="absolute bottom-[100%] left-0 right-0 mb-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-55 overflow-hidden divide-y divide-slate-100 animate-scale-in">
                            {/* Add New Option Input Field Inside the Dropdown */}
                            <div
                              className="p-3 bg-slate-50 flex gap-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="text"
                                value={newWarningOptionInput}
                                onChange={(e) =>
                                  setNewWarningOptionInput(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    if (newWarningOptionInput.trim()) {
                                      handleAddWarningOption(
                                        newWarningOptionInput.trim(),
                                      );
                                      handlePwdFieldChange(
                                        tIdx,
                                        "bottomWarning",
                                        newWarningOptionInput.trim(),
                                      );
                                      setNewWarningOptionInput("");
                                      setActiveWarningDropdown(null);
                                    }
                                  }
                                }}
                                placeholder="Type to search or add warning..."
                                className="flex-1 bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-xs font-semibold focus:border-[var(--primary-color)] outline-none text-slate-800"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newWarningOptionInput.trim()) {
                                    handleAddWarningOption(
                                      newWarningOptionInput.trim(),
                                    );
                                    handlePwdFieldChange(
                                      tIdx,
                                      "bottomWarning",
                                      newWarningOptionInput.trim(),
                                    );
                                    setNewWarningOptionInput("");
                                    setActiveWarningDropdown(null);
                                  }
                                }}
                                className="bg-green-600 hover:bg-green-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition border-0 cursor-pointer whitespace-nowrap active:scale-95"
                              >
                                Add
                              </button>
                            </div>

                            {/* Options List */}
                            <div className="max-h-[180px] overflow-y-auto divide-y divide-slate-50">
                              {warningOptions
                                .filter((opt) =>
                                  opt
                                    .toLowerCase()
                                    .includes(
                                      newWarningOptionInput.toLowerCase(),
                                    ),
                                )
                                .map((opt) => (
                                  <div
                                    key={opt}
                                    onClick={() => {
                                      handlePwdFieldChange(
                                        tIdx,
                                        "bottomWarning",
                                        opt,
                                      );
                                      setActiveWarningDropdown(null);
                                    }}
                                    className="px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer flex items-center justify-between group"
                                  >
                                    <span className="truncate">{opt}</span>
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        handleDeleteWarningOption(e, opt)
                                      }
                                      className="text-slate-400 hover:text-red-650 p-1 rounded-md border-0 bg-transparent transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center justify-center hover:bg-red-50"
                                      title="Delete Option"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}

                              {warningOptions.filter((opt) =>
                                opt
                                  .toLowerCase()
                                  .includes(
                                    newWarningOptionInput.toLowerCase(),
                                  ),
                              ).length === 0 && (
                                  <div className="px-3 py-3 text-xs text-slate-400 font-semibold italic text-center">
                                    No matching options. Type above and click Add!
                                  </div>
                                )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {tablesList.length === 0 && (
              <div className="text-center p-8 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs font-semibold italic">
                No active tables built. Add one using the buttons above!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Messages */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl text-sm font-semibold animate-scale-in">
          ⚠️ {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl text-sm font-semibold animate-scale-in">
          ✔ {successMessage}
        </div>
      )}

      {/* Staff Role Notice Info */}
      {isStaffUser && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-bold text-amber-800 flex items-center gap-2 font-bangla">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Staff অ্যাকাউন্ট থেকে নোটিশ Draft হিসেবে তৈরি ও এডিট করা যাবে। নোটিশ পাবলিশ, শিডিউল ও উইনার নির্বাচন Admin / Manager / Super Admin করবেন।
          </span>
        </div>
      )}

      {/* Action buttons */}
      <div className="border-t border-slate-100 pt-6 flex flex-wrap justify-end gap-3 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-3 bg-slate-500 hover:bg-slate-600 text-white rounded-xl font-bold transition active:scale-95 text-xs uppercase tracking-wider border-0 cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={(e) => {
            handleSubmit(e as any, "inactive");
          }}
          className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold px-5 py-3 rounded-xl shadow-xs transition active:scale-95 disabled:opacity-50 flex items-center gap-2 text-xs uppercase tracking-wider cursor-pointer border-0"
        >
          Save as Draft
        </button>

        {!isStaffUser && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              let defaultDateOnly = "";
              let defaultTimeOnly = "";
              const currentPublishDate = publishDate || "";
              if (currentPublishDate) {
                const parts = currentPublishDate.trim().split(/\s+/);
                if (parts.length >= 2) {
                  defaultDateOnly = parts[0];
                  defaultTimeOnly = parts.slice(1).join(" ");
                } else {
                  defaultDateOnly = parts[0];
                  defaultTimeOnly = "12:00 PM";
                }
              } else {
                const now = new Date();
                const d = String(now.getDate()).padStart(2, "0");
                const m = String(now.getMonth() + 1).padStart(2, "0");
                const y = now.getFullYear();
                defaultDateOnly = `${d}-${m}-${y}`;

                let hrs = now.getHours();
                const mins = String(now.getMinutes()).padStart(2, "0");
                const ampm = hrs >= 12 ? "PM" : "AM";
                hrs = hrs % 12;
                hrs = hrs ? hrs : 12;
                defaultTimeOnly = `${String(hrs).padStart(2, "0")}:${mins} ${ampm}`;
              }
              setModalScheduledDateOnly(defaultDateOnly);
              setModalScheduledTimeOnly(defaultTimeOnly);
              setModalScheduledDate(currentPublishDate);
              setShowScheduleModal(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-750 text-white font-extrabold px-5 py-3 rounded-xl shadow-md transition active:scale-95 disabled:opacity-50 flex items-center gap-2 text-xs uppercase tracking-wider cursor-pointer border-0"
          >
            <Calendar className="w-4 h-4" /> Schedule
          </button>
        )}

        {(!isStaffUser || (isEdit && notice?.status === "active")) && (
          <button
            type="button"
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              handleSubmit(e as any, "active");
            }}
            className="bg-[var(--primary-color)] hover:bg-green-700 !text-white font-extrabold px-7 py-3 rounded-xl shadow-lg shadow-green-600/20 transition active:scale-95 disabled:opacity-50 flex items-center gap-2 text-xs uppercase tracking-wider border-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isEdit ? "Updating..." : "Publishing..."}
              </>
            ) : isStaffUser ? (
              "Save Changes"
            ) : (
              "Publish Notice"
            )}
          </button>
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* DYNAMIC DOCUMENT & IMAGE PREVIEW MODAL */}
      {/* ---------------------------------------------------- */}
      {showPreviewModal && modalPreviewUrl && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 select-none animate-scale-in">
          <div className="bg-white rounded-3xl p-6 max-w-4xl w-full border border-slate-150 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center border-b pb-4 mb-4 shrink-0">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-[var(--primary-color)]" /> Document
                Previewer
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowPreviewModal(false);
                  setModalPreviewUrl(null);
                  setModalPreviewType(null);
                }}
                className="text-white bg-slate-600 hover:bg-slate-700 px-3 py-1.5 rounded-xl transition font-bold border-0"
              >
                ✕ Close
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-50 rounded-2xl border border-slate-200 p-2 min-h-0 flex items-center justify-center">
              {modalPreviewType === "image" ? (
                <img
                  src={modalPreviewUrl}
                  alt="Notice Preview"
                  className="max-w-full max-h-[60vh] object-contain rounded-xl shadow-xs mx-auto"
                />
              ) : (
                <iframe
                  src={`${modalPreviewUrl}#toolbar=0`}
                  className="w-full h-[65vh] border-0 rounded-xl"
                  title="PDF Notice Document Preview"
                ></iframe>
              )}
            </div>

            <div className="mt-4 pt-4 border-t flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowPreviewModal(false);
                  setModalPreviewUrl(null);
                  setModalPreviewType(null);
                }}
                className="bg-slate-800 hover:bg-slate-900 text-white font-extrabold px-3 py-2.5 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* PREMIUM GLASSMORPHISM SCHEDULE POPUP MODAL */}
      {/* ---------------------------------------------------- */}
      {showScheduleModal && (
        <div
          onClick={() => setShowScheduleModal(false)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1000] flex items-center justify-center p-4 select-none animate-scale-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-2xl flex flex-col relative overflow-hidden"
          >
            {/* Design accents */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

            <div className="flex justify-between items-center border-b pb-4 mb-4 shrink-0">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600 animate-pulse" />{" "}
                নোটিশ শিডিউল করুন (Schedule Notice)
              </h3>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="text-slate-400 hover:text-slate-600 transition text-lg bg-transparent border-0 cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 py-2">
              <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                নোটিশটি স্বয়ংক্রিয়ভাবে পাবলিশ করার জন্য ভবিষ্যতের একটি তারিখ এবং
                সময় নির্বাচন করুন। নির্ধারিত সময়ের পূর্বে পাবলিক পেজে নোটিশটি
                লুকানো থাকবে।
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 relative">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                    পাবলিশের তারিখ (Publish Date)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={modalScheduledDateOnly}
                      onChange={(e) =>
                        setModalScheduledDateOnly(e.target.value)
                      }
                      placeholder="তারিখ সিলেক্ট করুন..."
                      className="flatpickr-date-modal bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-3 text-slate-800 outline-none text-xs font-bold focus:border-indigo-500 focus:bg-white transition cursor-pointer w-full shadow-xs"
                    />
                    <Calendar className="w-3.5 h-3.5 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2 relative">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                    পাবলিশের সময় (Publish Time)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={modalScheduledTimeOnly}
                      onChange={(e) =>
                        setModalScheduledTimeOnly(e.target.value)
                      }
                      placeholder="সময় সিলেক্ট করুন..."
                      className="flatpickr-time-modal bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-3 text-slate-800 outline-none text-xs font-bold focus:border-indigo-500 focus:bg-white transition cursor-pointer w-full shadow-xs"
                    />
                    <Clock className="w-3.5 h-3.5 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border border-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleModalScheduleConfirm}
                className="bg-[var(--primary-color)] hover:bg-green-700 !text-white font-extrabold px-3 py-2.5 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 cursor-pointer border-0 shadow-lg shadow-green-600/20 flex items-center gap-1.5"
              >
                Add Schedule
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Excel Import Modal */}
      {isExcelModalOpen && tablesList[importTargetTableIdx] && (
        <ExcelImportModal
          isOpen={isExcelModalOpen}
          onClose={() => {
            setIsExcelModalOpen(false);
            setClipboardData(null);
          }}
          destinationHeaders={tablesList[importTargetTableIdx].headers}
          category={category}
          defaultLocation={tablesList[importTargetTableIdx].workLocation}
          defaultLastDate={lastDate}
          initialClipboardData={clipboardData}
          onConfirmImport={handleConfirmExcelImport}
        />
      )}

      {/* Category-Based Excel Notice Entry Modal */}
      <CategoryExcelImportModal
        isOpen={showCategoryExcelModal}
        onClose={() => setShowCategoryExcelModal(false)}
        initialCategory={category}
        onApply={handleApplyCategoryExcel}
      />
    </form>
  );
}
