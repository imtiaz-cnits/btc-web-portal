"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  formatDateDhaka,
  getFiscalYearOptions,
  isNoticeExpired,
  normalizeFiscalYear,
  parseDateSafe,
  sortNoticesByDates,
} from "@/lib/date";
import NoticesTable from "@/components/dashboard/NoticesTable";
import {
  Plus,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarRange,
  Search,
  X,
  Wrench,
} from "lucide-react";

export interface SerializedAdminNotice {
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
  content?: string | null;
  filePath?: string | null;
  tableData?: string | null;
}

interface AdminNoticesClientProps {
  initialNotices: SerializedAdminNotice[];
  initialFilter: string;
  initialSearch: string;
  initialYear: string;
  initialPage: number;
  initialLimit: number;
  now: string;
}

const ALLOWED_FILTERS = new Set([
  "live-ltm",
  "live-otm",
  "rich-description",
  "pending",
  "winners",
  "draft",
  "scheduled",
  "noa-accept",
]);

const LIMITS = [10, 30, 50, 100];

/**
 * Extracts a flat lowercase searchable string covering EVERYTHING in a notice:
 * title, fiscal year, raw year, category, type, status, dates, rich content, and tableData (Tender IDs, works, locations, winners).
 */
function buildNoticeSearchHaystack(
  n: SerializedAdminNotice,
  fiscalYear: string,
  nowDate: Date
): string {
  const parts: string[] = [
    n.title || "",
    n.year || "",
    fiscalYear,
    n.category || "",
    (n.category || "").replace(/_/g, " "),
    n.type || "",
    n.status || "",
  ];

  // Computed human status keywords
  if (n.status !== "active") {
    parts.push("draft", "inactive");
  } else if (n.publishDate && new Date(n.publishDate) > nowDate) {
    parts.push("scheduled");
  } else if (n.category === "LOTTERY_RESULT") {
    parts.push("winner", "winner publish", "lottery result");
  } else if (n.lastDate && isNoticeExpired(n.lastDate, nowDate)) {
    parts.push(n.category === "OTM" || n.type === "TEXT" ? "expired" : "pending");
  } else {
    parts.push("active", "live");
  }

  if (n.publishDate) parts.push(formatDateDhaka(n.publishDate));
  if (n.lastDate) parts.push(formatDateDhaka(n.lastDate));
  if (n.lotteryDate) parts.push(formatDateDhaka(n.lotteryDate));

  if (n.content) {
    parts.push(n.content.replace(/<[^>]+>/g, " "));
  }

  if (n.tableData) {
    // Strip JSON punctuation so searching Tender IDs, descriptions, locations, winners works seamlessly
    parts.push(n.tableData.replace(/[{}\[\]"]/g, " "));
  }

  return parts.join(" ").toLowerCase();
}

export default function AdminNoticesClient({
  initialNotices,
  initialFilter,
  initialSearch,
  initialYear,
  initialPage,
  initialLimit,
  now,
}: AdminNoticesClientProps) {
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<string>(
    ALLOWED_FILTERS.has(initialFilter) ? initialFilter : "live-ltm"
  );
  const [selectedYear, setSelectedYear] = useState<string>(initialYear || "all");
  const [localSearch, setLocalSearch] = useState<string>(initialSearch || "");
  const [currentPage, setCurrentPage] = useState<number>(
    Number.isFinite(initialPage) && initialPage > 0 ? initialPage : 1
  );
  const [currentLimit, setCurrentLimit] = useState<number>(
    LIMITS.includes(initialLimit) ? initialLimit : 10
  );
  const [limitMenuOpen, setLimitMenuOpen] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const limitDropdownRef = useRef<HTMLDivElement>(null);
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  // Sync topbar search parameter into local search when URL search changes
  const urlSearch = searchParams?.get("search");
  useEffect(() => {
    if (urlSearch !== null && urlSearch !== undefined && urlSearch !== localSearch) {
      setLocalSearch(urlSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSearch]);

  const query = localSearch.toLowerCase().trim();

  // Sync if URL filter/year/limit/page changes externally (e.g. browser Back/Forward)
  useEffect(() => {
    const paramFilter = searchParams?.get("filter");
    if (paramFilter && ALLOWED_FILTERS.has(paramFilter) && paramFilter !== filter) {
      setFilter(paramFilter);
    }
    const paramYear = searchParams?.get("year");
    if (paramYear && paramYear !== selectedYear) {
      setSelectedYear(paramYear);
    }
    const paramLimit = parseInt(searchParams?.get("limit") || "", 10);
    if (LIMITS.includes(paramLimit) && paramLimit !== currentLimit) {
      setCurrentLimit(paramLimit);
    }
    const paramPage = parseInt(searchParams?.get("page") || "", 10);
    if (Number.isFinite(paramPage) && paramPage > 0 && paramPage !== currentPage) {
      setCurrentPage(paramPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Reset to page 1 when search query or year changes
  useEffect(() => {
    setCurrentPage(1);
  }, [query, selectedYear]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (limitDropdownRef.current && !limitDropdownRef.current.contains(target)) {
        setLimitMenuOpen(false);
      }
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(target)) {
        setYearMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update browser URL cleanly without triggering Next.js RSC roundtrip / blank transition
  const syncUrl = (
    nextFilter: string,
    nextPage: number,
    nextLimit: number,
    nextYear: string
  ) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    params.set("filter", nextFilter);
    params.set("limit", String(nextLimit));
    if (nextYear && nextYear !== "all") {
      params.set("year", nextYear);
    } else {
      params.delete("year");
    }
    if (nextPage > 1) {
      params.set("page", String(nextPage));
    } else {
      params.delete("page");
    }
    const qs = params.toString();
    const nextUrl = `/admin/egp-notices${qs ? `?${qs}` : ""}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  };

  const handleTabChange = (nextFilter: string) => {
    setFilter(nextFilter);
    setCurrentPage(1);
    syncUrl(nextFilter, 1, currentLimit, selectedYear);
  };

  const handleYearChange = (nextYear: string) => {
    setSelectedYear(nextYear);
    setCurrentPage(1);
    setYearMenuOpen(false);
    syncUrl(filter, 1, currentLimit, nextYear);
  };

  const handleLimitChange = (nextLimit: number) => {
    setCurrentLimit(nextLimit);
    setCurrentPage(1);
    setLimitMenuOpen(false);
    syncUrl(filter, 1, nextLimit, selectedYear);
  };

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(nextPage);
    syncUrl(filter, nextPage, currentLimit, selectedYear);
  };

  const nowDate = useMemo(() => new Date(now), [now]);

  // Attach normalized fiscal year and searchable haystack to each notice once
  const enrichedNotices = useMemo(() => {
    return initialNotices.map((n) => {
      const fiscalYear = normalizeFiscalYear(n.year, n.publishDate || n.createdAt);
      return {
        notice: n,
        fiscalYear,
        haystack: buildNoticeSearchHaystack(n, fiscalYear, nowDate),
      };
    });
  }, [initialNotices, nowDate]);

  // Build dynamic Tender Fiscal Year dropdown options with accurate notice counts
  const fiscalYearDropdownOptions = useMemo(() => {
    const countsByFy = new Map<string, number>();
    const noticedYears: string[] = [];

    enrichedNotices.forEach(({ fiscalYear }) => {
      noticedYears.push(fiscalYear);
      countsByFy.set(fiscalYear, (countsByFy.get(fiscalYear) || 0) + 1);
    });

    const allOptions = getFiscalYearOptions(nowDate, noticedYears)
      .map((opt) => ({
        value: opt.value,
        label: opt.label,
        count: countsByFy.get(opt.value) || 0,
      }))
      // Show newest fiscal years first in dropdown for easy selection
      .sort((a, b) => {
        const startA = parseInt(a.value.split("-")[0], 10) || 0;
        const startB = parseInt(b.value.split("-")[0], 10) || 0;
        return startB - startA;
      });

    return allOptions;
  }, [enrichedNotices, nowDate]);

  // Apply Tender Year filter + Universal Dynamic Search filter
  const baseFiltered = useMemo(() => {
    return enrichedNotices
      .filter(({ fiscalYear, haystack }) => {
        if (selectedYear !== "all" && fiscalYear !== selectedYear) {
          return false;
        }
        if (query) {
          // Support multi-word search (every token must match somewhere in the notice)
          const tokens = query.split(/\s+/).filter(Boolean);
          return tokens.every((tok) => haystack.includes(tok));
        }
        return true;
      })
      .map(({ notice }) => notice);
  }, [enrichedNotices, selectedYear, query]);

  // Tab counts (excluding removed "Published" tab)
  const counts = useMemo(() => {
    const isPublishedNow = (n: SerializedAdminNotice) =>
      n.status === "active" &&
      (!n.publishDate || new Date(n.publishDate) <= nowDate);

    return {
      liveLtm: baseFiltered.filter(
        (n) =>
          isPublishedNow(n) &&
          n.category === "LTM" &&
          n.type !== "TEXT" &&
          (!n.lastDate || !isNoticeExpired(n.lastDate, nowDate))
      ).length,
      liveOtm: baseFiltered.filter(
        (n) => isPublishedNow(n) && n.category === "OTM" && n.type !== "TEXT"
      ).length,
      richDescription: baseFiltered.filter(
        (n) => isPublishedNow(n) && n.type === "TEXT"
      ).length,
      pending: baseFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.lastDate &&
          isNoticeExpired(n.lastDate, nowDate) &&
          n.category !== "LOTTERY_RESULT" &&
          n.category !== "OTM" &&
          n.type !== "TEXT"
      ).length,
      winners: baseFiltered.filter(
        (n) => n.status === "active" && n.category === "LOTTERY_RESULT"
      ).length,
      draft: baseFiltered.filter((n) => n.status !== "active").length,
      scheduled: baseFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.publishDate &&
          new Date(n.publishDate) > nowDate
      ).length,
    };
  }, [baseFiltered, nowDate]);

  // Active tab list + date sorting
  const sortedNotices = useMemo(() => {
    const isPublishedNow = (n: SerializedAdminNotice) =>
      n.status === "active" &&
      (!n.publishDate || new Date(n.publishDate) <= nowDate);

    let list = baseFiltered;
    if (filter === "live-ltm") {
      list = baseFiltered.filter(
        (n) =>
          isPublishedNow(n) &&
          n.category === "LTM" &&
          n.type !== "TEXT" &&
          (!n.lastDate || !isNoticeExpired(n.lastDate, nowDate))
      );
    } else if (filter === "live-otm") {
      list = baseFiltered.filter(
        (n) => isPublishedNow(n) && n.category === "OTM" && n.type !== "TEXT"
      );
    } else if (filter === "rich-description") {
      list = baseFiltered.filter(
        (n) => isPublishedNow(n) && n.type === "TEXT"
      );
    } else if (filter === "draft") {
      list = baseFiltered.filter((n) => n.status !== "active");
    } else if (filter === "scheduled") {
      list = baseFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.publishDate &&
          new Date(n.publishDate) > nowDate
      );
    } else if (filter === "pending") {
      list = baseFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.lastDate &&
          isNoticeExpired(n.lastDate, nowDate) &&
          n.category !== "LOTTERY_RESULT" &&
          n.category !== "OTM" &&
          n.type !== "TEXT"
      );
    } else if (filter === "winners") {
      list = baseFiltered.filter(
        (n) => n.status === "active" && n.category === "LOTTERY_RESULT"
      );
    }

    if (filter === "noa-accept") {
      return [];
    }

    const getPublishTime = (n: SerializedAdminNotice) => {
      const parsed = parseDateSafe(n.publishDate || n.createdAt);
      return parsed ? parsed.getTime() : 0;
    };
    const getCreatedTime = (n: SerializedAdminNotice) => {
      const parsed = parseDateSafe(n.createdAt);
      return parsed ? parsed.getTime() : 0;
    };

    // Live OTM & Rich Description: most recent publish date on top
    if (filter === "live-otm" || filter === "rich-description") {
      return [...list].sort((a, b) => {
        const pubA = getPublishTime(a);
        const pubB = getPublishTime(b);
        if (pubB !== pubA) return pubB - pubA;
        return getCreatedTime(b) - getCreatedTime(a);
      });
    }

    // Pending: oldest publish date on top
    if (filter === "pending") {
      return [...list].sort((a, b) => {
        const pubA = getPublishTime(a);
        const pubB = getPublishTime(b);
        if (pubA === 0 && pubB !== 0) return 1;
        if (pubB === 0 && pubA !== 0) return -1;
        if (pubA !== pubB) return pubA - pubB;
        return getCreatedTime(a) - getCreatedTime(b);
      });
    }

    return sortNoticesByDates(list, (n) => {
      const expired = n.lastDate && isNoticeExpired(n.lastDate, nowDate);
      return expired &&
        n.category !== "LOTTERY_RESULT" &&
        n.category !== "OTM" &&
        n.type !== "TEXT"
        ? "LOTTERY_PENDING"
        : n.category;
    });
  }, [baseFiltered, filter, nowDate]);

  const totalPages = Math.ceil(sortedNotices.length / currentLimit);
  const activePage = Math.min(Math.max(1, currentPage), totalPages || 1);
  const paginatedNotices = sortedNotices.slice(
    (activePage - 1) * currentLimit,
    activePage * currentLimit
  );

  // Published tab removed as requested; NOA ACCEPT added right of Scheduled
  const tabItems: Array<{
    key: string;
    label: string;
    count?: number;
    activeBadge: string;
  }> = [
    { key: "live-ltm", label: "Live LTM", count: counts.liveLtm, activeBadge: "bg-green-50 text-green-700" },
    { key: "live-otm", label: "Live OTM", count: counts.liveOtm, activeBadge: "bg-teal-50 text-teal-700" },
    { key: "rich-description", label: "Rich Description", count: counts.richDescription, activeBadge: "bg-amber-50 text-amber-700" },
    { key: "pending", label: "Pending", count: counts.pending, activeBadge: "bg-purple-50 text-purple-700" },
    { key: "winners", label: "Winners", count: counts.winners, activeBadge: "bg-emerald-50 text-emerald-700" },
    { key: "draft", label: "Drafts", count: counts.draft, activeBadge: "bg-amber-50 text-amber-700" },
    { key: "scheduled", label: "Scheduled", count: counts.scheduled, activeBadge: "bg-blue-50 text-blue-700" },
    { key: "noa-accept", label: "NOA ACCEPT", activeBadge: "bg-emerald-50 text-emerald-700" },
  ];

  const selectedYearCount =
    selectedYear === "all"
      ? initialNotices.length
      : fiscalYearDropdownOptions.find((y) => y.value === selectedYear)?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Top action block */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileCheck2 className="w-6 h-6 text-[var(--primary-color)]" />
            Tender Notices
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Manage and track your active, inactive, file-based, or table-grid notices.
          </p>
        </div>
        <Link
          href="/admin/egp-notices/add"
          className="bg-[var(--primary-color)] !text-white hover:bg-green-700 font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-green-600/20 text-sm flex items-center gap-2 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 !text-white" />
          Add Notice
        </Link>
      </div>

      {/* Filter Tabs (Box/Button Style) + Dynamic Searchbar + Tender Fiscal Year Dropdown + Show Entry Dropdown */}
      <div className="flex flex-col xl:flex-row justify-between xl:items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs shrink-0 select-none">
        <div className="flex flex-wrap items-center gap-1.5 w-full xl:flex-1 xl:min-w-0">
          {tabItems.map((tab) => {
            const isActive = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`px-3 py-2 rounded-xl text-[11.5px] font-bold uppercase tracking-wider border transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                  isActive
                    ? "bg-[var(--primary-color)] border-[var(--primary-color)] !text-white shadow-sm shadow-emerald-600/25"
                    : "bg-slate-50/95 hover:bg-emerald-50/80 border-slate-200/90 hover:border-emerald-300 text-slate-600 hover:text-emerald-800 shadow-2xs"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-extrabold leading-none transition-all duration-200 ${
                      isActive
                        ? "bg-white text-emerald-700"
                        : "bg-white border border-slate-200/90 text-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Controls: Dynamic Universal Searchbar + Tender Fiscal Year Custom Dropdown + Show Limit */}
        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 w-full xl:w-auto xl:ml-auto xl:shrink-0">
          {/* Dynamic Universal Searchbar */}
          <div className="relative w-full max-w-[260px] sm:w-[215px] sm:max-w-none shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search title, ID, date, year..."
              className="w-full bg-white border border-slate-200 focus:border-[var(--primary-color)] rounded-xl pl-8 pr-7 py-2 text-xs font-semibold text-slate-700 outline-none shadow-2xs transition"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 p-0 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Tender Fiscal Year Custom Dropdown (directly left of Show entry) */}
          <div className="relative inline-block text-left select-none" ref={yearDropdownRef}>
            <button
              type="button"
              onClick={() => setYearMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-between gap-2 bg-white hover:bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition cursor-pointer min-w-[148px] shadow-2xs active:scale-95"
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <CalendarRange className="w-3.5 h-3.5 text-[var(--primary-color)] shrink-0" />
                <span>
                  {selectedYear === "all"
                    ? `All Years (${selectedYearCount})`
                    : `${selectedYear} (${selectedYearCount})`}
                </span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-300 shrink-0 ${
                  yearMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {yearMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-40 py-1 max-h-72 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => handleYearChange("all")}
                  className={`w-full text-left px-3 py-2 text-xs font-bold transition cursor-pointer border-0 flex items-center justify-between ${
                    selectedYear === "all"
                      ? "bg-emerald-50 text-[var(--primary-color)]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>All Fiscal Years</span>
                  <span className="text-[11px] font-extrabold text-slate-500">
                    ({initialNotices.length})
                  </span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                {fiscalYearDropdownOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleYearChange(opt.value)}
                    className={`w-full text-left px-3 py-2 text-xs font-bold transition cursor-pointer border-0 flex items-center justify-between ${
                      selectedYear === opt.value
                        ? "bg-emerald-50 text-[var(--primary-color)]"
                        : "bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`text-[11px] font-extrabold ${
                        opt.count > 0 ? "text-emerald-700" : "text-slate-400"
                      }`}
                    >
                      ({opt.count})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Instant Limit Dropdown */}
          <div className="relative inline-block text-left select-none" ref={limitDropdownRef}>
            <button
              type="button"
              onClick={() => setLimitMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-between gap-2 bg-slate-600 hover:bg-slate-700 border-0 rounded-xl px-3 py-2 text-xs font-bold text-white transition cursor-pointer min-w-[96px] shadow-xs active:scale-95"
            >
              <span>Show {currentLimit}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white transition-transform duration-300 ${
                  limitMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {limitMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-32 bg-white border border-slate-200 rounded-xl shadow-lg z-40 py-1 overflow-hidden">
                {LIMITS.map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => handleLimitChange(limit)}
                    className={`w-full text-left px-3 py-2.5 text-xs font-bold transition cursor-pointer border-0 ${
                      currentLimit === limit
                        ? "bg-green-50 text-[var(--primary-color)]"
                        : "bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {limit} items
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Notices Table or NOA ACCEPT Under-Development Placeholder */}
      {filter === "noa-accept" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-[var(--primary-color)] flex items-center justify-center mx-auto mb-4">
            <Wrench className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-800 font-bangla mb-2">
            NOA ACCEPT — ডেভেলপমেন্ট পর্যায়ে আছে
          </h2>
          <p className="text-sm font-semibold text-slate-600 font-bangla max-w-md mx-auto leading-relaxed">
            এই সেকশনটি নিয়ে বর্তমানে কাজ চলছে, এটি এখনো ডেভেলপমেন্ট পর্যায়ে আছে। অনুগ্রহ করে একটু সময় নিয়ে অপেক্ষা করুন।
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <NoticesTable
                notices={paginatedNotices as any}
                startIndex={(activePage - 1) * currentLimit}
                now={now}
                activeFilter={filter}
              />
            </div>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm shrink-0">
              <span className="text-xs font-bold text-slate-500">
                Showing {Math.min((activePage - 1) * currentLimit + 1, sortedNotices.length)} to{" "}
                {Math.min(activePage * currentLimit, sortedNotices.length)} of {sortedNotices.length} entries
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePageChange(Math.max(1, activePage - 1))}
                  disabled={activePage === 1}
                  className="w-9 h-9 rounded-xl bg-slate-500 hover:bg-slate-600 text-white flex items-center justify-center font-bold transition-all border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4 text-white" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => handlePageChange(page)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs transition-all border-0 cursor-pointer ${
                      activePage === page
                        ? "bg-[var(--primary-color)] text-white shadow-md shadow-green-600/10"
                        : "bg-slate-400 hover:bg-slate-500 text-white"
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => handlePageChange(Math.min(totalPages, activePage + 1))}
                  disabled={activePage === totalPages}
                  className="w-9 h-9 rounded-xl bg-slate-500 hover:bg-slate-600 text-white flex items-center justify-center font-bold transition-all border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
