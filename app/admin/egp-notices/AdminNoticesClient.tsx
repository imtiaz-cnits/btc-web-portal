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
import NoaAcceptTable from "@/components/dashboard/NoaAcceptTable";
import {
  CommittedNoaDates,
  NoaAcceptEditableFields,
  NoaAcceptRow,
  NoaAcceptSavedEntry,
  buildNoaAcceptHeading,
  buildNoaRowSearchHaystack,
  extractNoaAcceptRows,
  sortNoaAcceptRows,
} from "@/lib/noaAcceptHelpers";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarRange,
  Search,
  X,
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
  initialNoaEntries?: Record<string, NoaAcceptSavedEntry>;
  initialFilter: string;
  initialSearch: string;
  initialYear: string;
  initialPage: number;
  initialLimit: number;
  initialNoaLimit?: number | "all";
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
const NOA_LIMITS: Array<number | "all"> = [20, 50, 100, "all"];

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
  initialNoaEntries = {},
  initialFilter,
  initialSearch,
  initialYear,
  initialPage,
  initialLimit,
  initialNoaLimit = 20,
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
  const [noaLimit, setNoaLimit] = useState<number | "all">(
    NOA_LIMITS.includes(initialNoaLimit) ? initialNoaLimit : 20
  );
  const [noaEntriesMap, setNoaEntriesMap] = useState<Record<string, NoaAcceptSavedEntry>>(
    initialNoaEntries
  );
  const [committedNoaDatesMap, setCommittedNoaDatesMap] = useState<
    Record<string, CommittedNoaDates>
  >(() => {
    const init: Record<string, CommittedNoaDates> = {};
    Object.entries(initialNoaEntries || {}).forEach(([k, v]) => {
      const noaDate = String(v?.noaAcceptDate || "").trim();
      const pgDate = String(v?.pgLastDate || "").trim();
      if (noaDate || pgDate) {
        init[k] = { noaAcceptDate: noaDate, pgLastDate: pgDate };
      }
    });
    return init;
  });
  const noaEntriesRef = useRef<Record<string, NoaAcceptSavedEntry>>(initialNoaEntries);
  const noaSavedSnapshotRef = useRef<Record<string, string>>({});
  const [noaSaveStatus, setNoaSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [noaSaveError, setNoaSaveError] = useState<string>("");
  const noaSavedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [limitMenuOpen, setLimitMenuOpen] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const limitDropdownRef = useRef<HTMLDivElement>(null);
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  const serializeNoaFields = (entry?: Partial<NoaAcceptEditableFields>) =>
    JSON.stringify({
      projectName: entry?.projectName ?? "",
      noaAcceptDate: entry?.noaAcceptDate ?? "",
      pgLastDate: entry?.pgLastDate ?? "",
      pgPaymentDateOk: entry?.pgPaymentDateOk ?? "",
      sale: entry?.sale ?? "",
    });

  // Initialize snapshot map from preloaded entries
  useEffect(() => {
    const snapshots: Record<string, string> = {};
    const datesMap: Record<string, CommittedNoaDates> = {};
    Object.entries(initialNoaEntries || {}).forEach(([k, v]) => {
      snapshots[k] = serializeNoaFields(v);
      const noaDate = String(v?.noaAcceptDate || "").trim();
      const pgDate = String(v?.pgLastDate || "").trim();
      if (noaDate || pgDate) {
        datesMap[k] = { noaAcceptDate: noaDate, pgLastDate: pgDate };
      }
    });
    noaSavedSnapshotRef.current = { ...snapshots, ...noaSavedSnapshotRef.current };
    setCommittedNoaDatesMap((prev) => ({ ...datesMap, ...prev }));
  }, [initialNoaEntries]);

  // Refresh NOA Accept entries live from MySQL when switching to NOA tab or returning to browser window
  useEffect(() => {
    if (filter !== "noa-accept") return;
    let active = true;

    const refreshLiveNoaEntries = async () => {
      try {
        const res = await fetch(`/api/noa-accept?_ts=${Date.now()}`, {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        });
        const data = await res.json();
        if (!active || !data?.success || !data?.entries) return;
        const serverEntries = data.entries as Record<string, NoaAcceptSavedEntry>;
        setNoaEntriesMap((prev) => {
          const merged = { ...prev, ...serverEntries };
          noaEntriesRef.current = merged;
          return merged;
        });
        const nextDatesMap: Record<string, CommittedNoaDates> = {};
        Object.entries(serverEntries).forEach(([k, v]) => {
          noaSavedSnapshotRef.current[k] = serializeNoaFields(v);
          const noaDate = String(v?.noaAcceptDate || "").trim();
          const pgDate = String(v?.pgLastDate || "").trim();
          if (noaDate || pgDate) {
            nextDatesMap[k] = { noaAcceptDate: noaDate, pgLastDate: pgDate };
          }
        });
        setCommittedNoaDatesMap(nextDatesMap);
      } catch (err) {
        console.error("Failed to sync live NOA Accept entries:", err);
      }
    };

    void refreshLiveNoaEntries();
    const onFocus = () => {
      void refreshLiveNoaEntries();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [filter]);

  const handleNoaFieldChange = (
    row: NoaAcceptRow,
    field: keyof NoaAcceptEditableFields,
    value: string
  ) => {
    setNoaEntriesMap((prev) => {
      const current = prev[row.rowKey] || {
        rowKey: row.rowKey,
        noticeId: row.noticeId,
        tenderId: row.tenderId,
        projectName: "",
        noaAcceptDate: "",
        pgLastDate: "",
        pgPaymentDateOk: "",
        sale: "",
      };
      const updated: NoaAcceptSavedEntry = {
        ...current,
        noticeId: row.noticeId,
        tenderId: row.tenderId,
        [field]: value,
      };
      const next = { ...prev, [row.rowKey]: updated };
      noaEntriesRef.current = next;
      return next;
    });
  };

  const handleNoaSaveRow = async (
    row: NoaAcceptRow,
    overrideField?: { field: keyof NoaAcceptEditableFields; value: string }
  ) => {
    const existing = noaEntriesRef.current[row.rowKey] || {
      rowKey: row.rowKey,
      noticeId: row.noticeId,
      tenderId: row.tenderId,
      projectName: "",
      noaAcceptDate: "",
      pgLastDate: "",
      pgPaymentDateOk: "",
      sale: "",
    };

    const payloadEntry: NoaAcceptSavedEntry = overrideField
      ? { ...existing, [overrideField.field]: overrideField.value }
      : existing;

    const currentSerialized = serializeNoaFields(payloadEntry);
    const lastSavedSerialized =
      noaSavedSnapshotRef.current[row.rowKey] ?? serializeNoaFields({});

    if (currentSerialized === lastSavedSerialized) {
      return;
    }

    setNoaSaveStatus("saving");
    setNoaSaveError("");

    try {
      const res = await fetch("/api/noa-accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          rowKey: row.rowKey,
          noticeId: row.noticeId,
          tenderId: row.tenderId,
          projectName: payloadEntry.projectName,
          noaAcceptDate: payloadEntry.noaAcceptDate,
          pgLastDate: payloadEntry.pgLastDate,
          pgPaymentDateOk: payloadEntry.pgPaymentDateOk,
          sale: payloadEntry.sale,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save NOA Accept row.");
      }

      noaSavedSnapshotRef.current[row.rowKey] = currentSerialized;
      const trimmedNoaDate = String(payloadEntry.noaAcceptDate || "").trim();
      const trimmedPgDate = String(payloadEntry.pgLastDate || "").trim();
      setCommittedNoaDatesMap((prev) => {
        const prevEntry = prev[row.rowKey];
        if (
          (prevEntry?.noaAcceptDate || "") === trimmedNoaDate &&
          (prevEntry?.pgLastDate || "") === trimmedPgDate
        ) {
          return prev;
        }
        const next = { ...prev };
        if (trimmedNoaDate || trimmedPgDate) {
          next[row.rowKey] = {
            noaAcceptDate: trimmedNoaDate,
            pgLastDate: trimmedPgDate,
          };
        } else {
          delete next[row.rowKey];
        }
        return next;
      });
      setNoaSaveStatus("saved");
      if (noaSavedBadgeTimerRef.current) {
        clearTimeout(noaSavedBadgeTimerRef.current);
      }
      noaSavedBadgeTimerRef.current = setTimeout(() => {
        setNoaSaveStatus("idle");
      }, 2500);
    } catch (err: any) {
      console.error("Failed to save NOA Accept entry:", err);
      setNoaSaveStatus("error");
      setNoaSaveError(err?.message || "Failed to save changes.");
    }
  };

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
    const rawParamLimit = (searchParams?.get("limit") || "").trim().toLowerCase();
    const effectiveFilter = paramFilter && ALLOWED_FILTERS.has(paramFilter) ? paramFilter : filter;
    if (effectiveFilter === "noa-accept") {
      if (rawParamLimit === "all" && noaLimit !== "all") {
        setNoaLimit("all");
      } else {
        const parsedNoaLimit = parseInt(rawParamLimit, 10);
        if (NOA_LIMITS.includes(parsedNoaLimit) && parsedNoaLimit !== noaLimit) {
          setNoaLimit(parsedNoaLimit);
        }
      }
    } else {
      const paramLimit = parseInt(rawParamLimit, 10);
      if (LIMITS.includes(paramLimit) && paramLimit !== currentLimit) {
        setCurrentLimit(paramLimit);
      }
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
    nextLimit: number | "all",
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
    const activeLimit = nextFilter === "noa-accept" ? noaLimit : currentLimit;
    syncUrl(nextFilter, 1, activeLimit, selectedYear);
  };

  const handleYearChange = (nextYear: string) => {
    setSelectedYear(nextYear);
    setCurrentPage(1);
    setYearMenuOpen(false);
    const activeLimit = filter === "noa-accept" ? noaLimit : currentLimit;
    syncUrl(filter, 1, activeLimit, nextYear);
  };

  const handleLimitChange = (nextLimit: number) => {
    setCurrentLimit(nextLimit);
    setCurrentPage(1);
    setLimitMenuOpen(false);
    syncUrl(filter, 1, nextLimit, selectedYear);
  };

  const handleNoaLimitChange = (nextLimit: number | "all") => {
    setNoaLimit(nextLimit);
    setCurrentPage(1);
    setLimitMenuOpen(false);
    syncUrl(filter, 1, nextLimit, selectedYear);
  };

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(nextPage);
    const activeLimit = filter === "noa-accept" ? noaLimit : currentLimit;
    syncUrl(filter, nextPage, activeLimit, selectedYear);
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

  // Dynamic NOA Accept rows extracted ONLY from yellow-highlighted winner rows of active Winner notices
  const allNoaRows = useMemo(
    () => extractNoaAcceptRows(initialNotices),
    [initialNotices]
  );

  const filteredNoaRows = useMemo(() => {
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const matched = allNoaRows.filter((row) => {
      if (selectedYear !== "all" && row.fiscalYear !== selectedYear) {
        return false;
      }
      if (tokens.length > 0) {
        const hay = buildNoaRowSearchHaystack(row, noaEntriesMap[row.rowKey]);
        return tokens.every((tok) => hay.includes(tok));
      }
      return true;
    });
    return sortNoaAcceptRows(matched, committedNoaDatesMap);
  }, [allNoaRows, selectedYear, query, noaEntriesMap, committedNoaDatesMap]);

  const noaHeading = useMemo(
    () => buildNoaAcceptHeading(selectedYear, nowDate),
    [selectedYear, nowDate]
  );

  const noaTotalPages =
    noaLimit === "all"
      ? 1
      : Math.ceil(filteredNoaRows.length / noaLimit);
  const activeNoaPage = Math.min(Math.max(1, currentPage), noaTotalPages || 1);
  const noaStartIndex =
    noaLimit === "all" ? 0 : (activeNoaPage - 1) * noaLimit;
  const paginatedNoaRows =
    noaLimit === "all"
      ? filteredNoaRows
      : filteredNoaRows.slice(noaStartIndex, activeNoaPage * noaLimit);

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
    { key: "rich-description", label: "Description", count: counts.richDescription, activeBadge: "bg-amber-50 text-amber-700" },
    { key: "pending", label: "Pending", count: counts.pending, activeBadge: "bg-purple-50 text-purple-700" },
    { key: "winners", label: "Winners", count: counts.winners, activeBadge: "bg-emerald-50 text-emerald-700" },
    { key: "draft", label: "Drafts", count: counts.draft, activeBadge: "bg-amber-50 text-amber-700" },
    { key: "scheduled", label: "Scheduled", count: counts.scheduled, activeBadge: "bg-blue-50 text-blue-700" },
    { key: "noa-accept", label: "NOA ACCEPT", count: filteredNoaRows.length, activeBadge: "bg-emerald-50 text-emerald-700" },
  ];

  const selectedYearCount =
    selectedYear === "all"
      ? initialNotices.length
      : fiscalYearDropdownOptions.find((y) => y.value === selectedYear)?.count ?? 0;

  return (
    <div className="space-y-4">
      {/* Filter Tabs (Compact Single-Line Box/Button Style) + Dynamic Searchbar + Tender Fiscal Year Dropdown + Show Entry Dropdown + Add Notice */}
      <div className="flex flex-col xl:flex-row justify-between xl:items-center gap-2 bg-white px-2.5 py-2 rounded-2xl border border-slate-200/90 shadow-xs shrink-0 select-none">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1 w-full xl:w-auto xl:min-w-0">
          {tabItems.map((tab) => {
            const isActive = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold uppercase tracking-tight border transition-all duration-200 flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap shrink-0 ${
                  isActive
                    ? "admin-notice-tab-active bg-[var(--primary-color)] border-[var(--primary-color)] !text-white shadow-sm shadow-emerald-600/25"
                    : "admin-notice-tab-btn bg-slate-50/95 hover:bg-emerald-50/80 border-slate-200/90 hover:border-emerald-300 text-slate-600 hover:text-emerald-800 shadow-2xs"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`admin-notice-tab-count text-[9.5px] px-1 py-0.5 rounded font-extrabold leading-none transition-all duration-200 ${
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

        {/* Right Controls: Dynamic Universal Searchbar + Tender Fiscal Year Custom Dropdown + Show Limit + Add Notice */}
        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 w-full xl:w-auto xl:ml-auto xl:shrink-0">
          {/* Dynamic Universal Searchbar */}
          <div className="relative w-full max-w-[220px] sm:w-[168px] 2xl:w-[195px] sm:max-w-none shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={
                filter === "noa-accept"
                  ? "Search Tender ID, work, winner..."
                  : "Search title, ID, date, year..."
              }
              className="w-full bg-white border border-slate-200 focus:border-[var(--primary-color)] rounded-lg pl-7 pr-6 py-1.5 text-[11.5px] font-semibold text-slate-700 outline-none shadow-2xs transition"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 p-0 cursor-pointer"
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
              className="inline-flex items-center justify-between gap-1.5 bg-white hover:bg-emerald-50/70 border border-emerald-200 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold text-slate-700 transition cursor-pointer min-w-[126px] shadow-2xs active:scale-95"
            >
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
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

          {/* Instant Limit Dropdown (NOA Accept uses 20, 50, 100, All; other tabs stay 10, 30, 50, 100) */}
          <div className="relative inline-block text-left select-none" ref={limitDropdownRef}>
            <button
              type="button"
              onClick={() => setLimitMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-between gap-1.5 bg-slate-600 hover:bg-slate-700 border-0 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold text-white transition cursor-pointer min-w-[82px] shadow-xs active:scale-95 whitespace-nowrap"
            >
              <span>
                {filter === "noa-accept"
                  ? noaLimit === "all"
                    ? "Show All"
                    : `Show ${noaLimit}`
                  : `Show ${currentLimit}`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white transition-transform duration-300 ${
                  limitMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {limitMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-32 bg-white border border-slate-200 rounded-xl shadow-lg z-40 py-1 overflow-hidden">
                {filter === "noa-accept"
                  ? NOA_LIMITS.map((limit) => (
                      <button
                        key={String(limit)}
                        type="button"
                        onClick={() => handleNoaLimitChange(limit)}
                        className={`w-full text-left px-3 py-2.5 text-xs font-bold transition cursor-pointer border-0 ${
                          noaLimit === limit
                            ? "bg-green-50 text-[var(--primary-color)]"
                            : "bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {limit === "all" ? "All" : `${limit} items`}
                      </button>
                    ))
                  : LIMITS.map((limit) => (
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

          {/* Add Notice Button placed directly right of Show Entry dropdown */}
          <Link
            href="/admin/egp-notices/add"
            className="bg-[var(--primary-color)] !text-white hover:bg-green-700 font-bold px-2.5 py-1.5 rounded-lg shadow-sm shadow-green-600/20 text-[11.5px] flex items-center gap-1 active:scale-95 transition-all shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 !text-white" />
            Add Notice
          </Link>
        </div>
      </div>

      {/* Notices Table or Dynamic NOA ACCEPT Table */}
      {filter === "noa-accept" ? (
        <>
          <NoaAcceptTable
            rows={paginatedNoaRows}
            startIndex={noaStartIndex}
            heading={noaHeading}
            totalFilteredCount={filteredNoaRows.length}
            entriesMap={noaEntriesMap}
            onFieldChange={handleNoaFieldChange}
            onSaveRow={handleNoaSaveRow}
            saveStatus={noaSaveStatus}
            saveError={noaSaveError}
          />

          {/* NOA Accept Pagination Controls (Default 20 rows/page; supports 20, 50, 100, All) */}
          {filteredNoaRows.length > 0 && (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm shrink-0">
              <span className="text-xs font-bold text-slate-500">
                {noaLimit === "all"
                  ? `Showing all ${filteredNoaRows.length} winner entries`
                  : `Showing ${Math.min(noaStartIndex + 1, filteredNoaRows.length)} to ${Math.min(
                      activeNoaPage * noaLimit,
                      filteredNoaRows.length
                    )} of ${filteredNoaRows.length} winner entries`}
              </span>

              {noaTotalPages > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePageChange(Math.max(1, activeNoaPage - 1))}
                    disabled={activeNoaPage === 1}
                    className="w-9 h-9 rounded-xl bg-slate-500 hover:bg-slate-600 text-white flex items-center justify-center font-bold transition-all border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4 text-white" />
                  </button>

                  {Array.from({ length: noaTotalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => handlePageChange(page)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs transition-all border-0 cursor-pointer ${
                        activeNoaPage === page
                          ? "bg-[var(--primary-color)] text-white shadow-md shadow-green-600/10"
                          : "bg-slate-400 hover:bg-slate-500 text-white"
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => handlePageChange(Math.min(noaTotalPages, activeNoaPage + 1))}
                    disabled={activeNoaPage === noaTotalPages}
                    className="w-9 h-9 rounded-xl bg-slate-500 hover:bg-slate-600 text-white flex items-center justify-center font-bold transition-all border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
            </div>
          )}
        </>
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
