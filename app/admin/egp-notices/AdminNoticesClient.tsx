"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { isNoticeExpired, sortNoticesByDates } from "@/lib/date";
import NoticesTable from "@/components/dashboard/NoticesTable";
import {
  Plus,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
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
  type: string;
  content?: string | null;
  filePath?: string | null;
  tableData?: string | null;
}

interface AdminNoticesClientProps {
  initialNotices: SerializedAdminNotice[];
  initialFilter: string;
  initialSearch: string;
  initialPage: number;
  initialLimit: number;
  now: string;
}

const ALLOWED_FILTERS = new Set([
  "live-ltm",
  "live-otm",
  "rich-description",
  "published",
  "pending",
  "winners",
  "draft",
  "scheduled",
]);

const LIMITS = [10, 30, 50, 100];

export default function AdminNoticesClient({
  initialNotices,
  initialFilter,
  initialSearch,
  initialPage,
  initialLimit,
  now,
}: AdminNoticesClientProps) {
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<string>(
    ALLOWED_FILTERS.has(initialFilter) ? initialFilter : "live-ltm"
  );
  const [currentPage, setCurrentPage] = useState<number>(
    Number.isFinite(initialPage) && initialPage > 0 ? initialPage : 1
  );
  const [currentLimit, setCurrentLimit] = useState<number>(
    LIMITS.includes(initialLimit) ? initialLimit : 10
  );
  const [limitMenuOpen, setLimitMenuOpen] = useState(false);
  const limitDropdownRef = useRef<HTMLDivElement>(null);

  // Sync live search query from AdminSearchBar in AdminLayout
  const urlSearch = searchParams?.get("search");
  const query = (urlSearch !== null && urlSearch !== undefined ? urlSearch : initialSearch)
    .toLowerCase()
    .trim();

  // Sync if URL filter/limit/page changes externally (e.g. browser Back/Forward)
  useEffect(() => {
    const paramFilter = searchParams?.get("filter");
    if (paramFilter && ALLOWED_FILTERS.has(paramFilter) && paramFilter !== filter) {
      setFilter(paramFilter);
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

  // Reset to page 1 when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  // Close limit dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        limitDropdownRef.current &&
        !limitDropdownRef.current.contains(event.target as Node)
      ) {
        setLimitMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update browser URL cleanly without triggering Next.js RSC roundtrip / blank transition
  const syncUrl = (nextFilter: string, nextPage: number, nextLimit: number) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    params.set("filter", nextFilter);
    params.set("limit", String(nextLimit));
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
    syncUrl(nextFilter, 1, currentLimit);
  };

  const handleLimitChange = (nextLimit: number) => {
    setCurrentLimit(nextLimit);
    setCurrentPage(1);
    setLimitMenuOpen(false);
    syncUrl(filter, 1, nextLimit);
  };

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(nextPage);
    syncUrl(filter, nextPage, currentLimit);
  };

  const nowDate = useMemo(() => new Date(now), [now]);

  // Search-filtered base list
  const searchFiltered = useMemo(() => {
    if (!query) return initialNotices;
    return initialNotices.filter(
      (n) =>
        n.title.toLowerCase().includes(query) ||
        (n.year && n.year.toLowerCase().includes(query)) ||
        n.category.toLowerCase().includes(query)
    );
  }, [initialNotices, query]);

  // Tab counts (matching server logic identically)
  const counts = useMemo(() => {
    const isPublishedNow = (n: SerializedAdminNotice) =>
      n.status === "active" &&
      (!n.publishDate || new Date(n.publishDate) <= nowDate);

    return {
      liveLtm: searchFiltered.filter(
        (n) =>
          isPublishedNow(n) &&
          n.category === "LTM" &&
          (!n.lastDate || !isNoticeExpired(n.lastDate, nowDate))
      ).length,
      liveOtm: searchFiltered.filter(
        (n) => isPublishedNow(n) && n.category === "OTM"
      ).length,
      richDescription: searchFiltered.filter(
        (n) => isPublishedNow(n) && n.type === "TEXT"
      ).length,
      published: searchFiltered.filter(
        (n) =>
          isPublishedNow(n) &&
          (n.category === "LOTTERY_RESULT" ||
            !n.lastDate ||
            !isNoticeExpired(n.lastDate, nowDate))
      ).length,
      pending: searchFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.lastDate &&
          isNoticeExpired(n.lastDate, nowDate) &&
          n.category !== "LOTTERY_RESULT" &&
          n.category !== "OTM" &&
          n.type !== "TEXT"
      ).length,
      winners: searchFiltered.filter(
        (n) => n.status === "active" && n.category === "LOTTERY_RESULT"
      ).length,
      draft: searchFiltered.filter((n) => n.status !== "active").length,
      scheduled: searchFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.publishDate &&
          new Date(n.publishDate) > nowDate
      ).length,
    };
  }, [searchFiltered, nowDate]);

  // Active tab list + date sorting
  const sortedNotices = useMemo(() => {
    const isPublishedNow = (n: SerializedAdminNotice) =>
      n.status === "active" &&
      (!n.publishDate || new Date(n.publishDate) <= nowDate);

    let list = searchFiltered;
    if (filter === "live-ltm") {
      list = searchFiltered.filter(
        (n) =>
          isPublishedNow(n) &&
          n.category === "LTM" &&
          (!n.lastDate || !isNoticeExpired(n.lastDate, nowDate))
      );
    } else if (filter === "live-otm") {
      list = searchFiltered.filter(
        (n) => isPublishedNow(n) && n.category === "OTM"
      );
    } else if (filter === "rich-description") {
      list = searchFiltered.filter(
        (n) => isPublishedNow(n) && n.type === "TEXT"
      );
    } else if (filter === "published") {
      list = searchFiltered.filter(
        (n) =>
          isPublishedNow(n) &&
          (n.category === "LOTTERY_RESULT" ||
            !n.lastDate ||
            !isNoticeExpired(n.lastDate, nowDate))
      );
    } else if (filter === "draft") {
      list = searchFiltered.filter((n) => n.status !== "active");
    } else if (filter === "scheduled") {
      list = searchFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.publishDate &&
          new Date(n.publishDate) > nowDate
      );
    } else if (filter === "pending") {
      list = searchFiltered.filter(
        (n) =>
          n.status === "active" &&
          n.lastDate &&
          isNoticeExpired(n.lastDate, nowDate) &&
          n.category !== "LOTTERY_RESULT" &&
          n.category !== "OTM" &&
          n.type !== "TEXT"
      );
    } else if (filter === "winners") {
      list = searchFiltered.filter(
        (n) => n.status === "active" && n.category === "LOTTERY_RESULT"
      );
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
  }, [searchFiltered, filter, nowDate]);

  const totalPages = Math.ceil(sortedNotices.length / currentLimit);
  const activePage = Math.min(Math.max(1, currentPage), totalPages || 1);
  const paginatedNotices = sortedNotices.slice(
    (activePage - 1) * currentLimit,
    activePage * currentLimit
  );

  const tabItems = [
    { key: "live-ltm", label: "Live LTM", count: counts.liveLtm, activeBadge: "bg-green-50 text-green-700" },
    { key: "live-otm", label: "Live OTM", count: counts.liveOtm, activeBadge: "bg-teal-50 text-teal-700" },
    { key: "rich-description", label: "Rich Description", count: counts.richDescription, activeBadge: "bg-amber-50 text-amber-700" },
    { key: "published", label: "Published", count: counts.published, activeBadge: "bg-green-50 text-green-700" },
    { key: "pending", label: "Pending", count: counts.pending, activeBadge: "bg-purple-50 text-purple-700" },
    { key: "winners", label: "Winners", count: counts.winners, activeBadge: "bg-emerald-50 text-emerald-700" },
    { key: "draft", label: "Drafts", count: counts.draft, activeBadge: "bg-amber-50 text-amber-700" },
    { key: "scheduled", label: "Scheduled", count: counts.scheduled, activeBadge: "bg-blue-50 text-blue-700" },
  ];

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

      {/* Instant Client-Side Filter Tabs & Limit Selector */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-px shrink-0 select-none">
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {tabItems.map((tab) => {
            const isActive = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`px-3 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition flex items-center gap-1.5 bg-transparent cursor-pointer ${
                  isActive
                    ? "border-[var(--primary-color)] text-[var(--primary-color)]"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                {tab.label}
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold transition-all duration-300 ${
                    isActive ? tab.activeBadge : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant Limit Dropdown */}
        <div className="pb-2.5">
          <div className="relative inline-block text-left select-none" ref={limitDropdownRef}>
            <button
              type="button"
              onClick={() => setLimitMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-between gap-2 bg-slate-600 hover:bg-slate-700 border-0 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition cursor-pointer min-w-[100px] shadow-xs active:scale-95"
            >
              <span>Show {currentLimit}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white transition-transform duration-300 ${
                  limitMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {limitMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-32 bg-white border border-slate-200 rounded-xl shadow-lg z-30 py-1 overflow-hidden">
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

      {/* Notices Table */}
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
    </div>
  );
}
