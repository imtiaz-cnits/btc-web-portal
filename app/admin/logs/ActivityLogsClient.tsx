"use client";

import React, { useState, useTransition } from "react";
import {
  Activity,
  History,
  RefreshCw,
  Trash2,
  User,
  Database,
  Shield,
  Search,
  Filter,
  Users,
  Zap,
  Layers,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Loader2,
  Check,
  ShieldAlert,
  Crown,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  fetchActivityLogsAction,
  clearActivityLogsAction,
} from "@/app/actions/logs";
import type { ActivityLogsResponse } from "@/lib/activityLogger";

const KNOWN_ACTIONS = [
  "LOGIN",
  "LOGOUT",
  "CREATE",
  "EDIT",
  "DELETE",
  "PUBLISH",
  "DRAFT",
  "SCHEDULE",
  "WINNER_DRAFT",
  "WINNER_PUBLISH",
  "PASSWORD_CHANGE",
  "PROFILE_UPDATE",
  "EMAIL_SENT",
];

const KNOWN_MODULES = [
  "Auth & Sessions",
  "EGP Notice",
  "Projects",
  "Gallery",
  "User Roles",
  "Profile",
];

function formatDhakaDateTime(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).formatToParts(d);

    const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
    return `${get("day")} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")}:${get("second")} ${get("dayPeriod").toLowerCase()}`;
  } catch {
    return isoStr;
  }
}

function renderRoleBadge(role: string) {
  const upper = (role || "STAFF").toUpperCase();
  if (upper === "SUPER_ADMIN") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-orange-500 text-white shadow-xs whitespace-nowrap">
        <Crown className="w-3 h-3 text-white" />
        SUPER ADMIN
      </span>
    );
  }
  if (upper === "ADMIN") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap">
        <ShieldCheck className="w-3 h-3 text-amber-600" />
        ADMIN
      </span>
    );
  }
  if (upper === "MANAGER") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-purple-100 text-purple-700 border border-purple-200 whitespace-nowrap">
        <Shield className="w-3 h-3 text-purple-600" />
        MANAGER
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-sky-100 text-sky-700 border border-sky-200 whitespace-nowrap">
      <User className="w-3 h-3 text-sky-600" />
      STAFF
    </span>
  );
}

function renderActionBadge(action: string) {
  const upper = (action || "").toUpperCase();
  const label = upper.replace(/_/g, " ");

  if (upper === "LOGIN") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-sky-50 text-sky-700 border border-sky-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (upper === "LOGOUT") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (upper === "CREATE" || upper === "PUBLISH" || upper === "WINNER_PUBLISH") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (upper === "DRAFT" || upper === "WINNER_DRAFT") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (upper === "SCHEDULE" || upper === "EMAIL_SENT") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-violet-50 text-violet-700 border border-violet-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (upper === "DELETE") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
      {label}
    </span>
  );
}

export default function ActivityLogsClient({
  initialData,
}: {
  initialData: ActivityLogsResponse;
}) {
  const [data, setData] = useState<ActivityLogsResponse>(initialData);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState("ALL");
  const [selectedAction, setSelectedAction] = useState("ALL");
  const [selectedModule, setSelectedModule] = useState("ALL");
  const [page, setPage] = useState(initialData.page || 1);

  const [isPending, startTransition] = useTransition();
  const [showClearModal, setShowClearModal] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadLogs = (overrides?: {
    search?: string;
    userEmail?: string;
    action?: string;
    module?: string;
    page?: number;
  }) => {
    const nextSearch = overrides?.search !== undefined ? overrides.search : search;
    const nextUser = overrides?.userEmail !== undefined ? overrides.userEmail : selectedUser;
    const nextAction = overrides?.action !== undefined ? overrides.action : selectedAction;
    const nextModule = overrides?.module !== undefined ? overrides.module : selectedModule;
    const nextPage = overrides?.page !== undefined ? overrides.page : page;

    startTransition(async () => {
      const res = await fetchActivityLogsAction({
        search: nextSearch,
        userEmail: nextUser,
        action: nextAction,
        module: nextModule,
        page: nextPage,
        limit: data.limit || 25,
      });

      if (res.success && res.data) {
        setData(res.data);
        setPage(res.data.page);
      } else {
        showToast("error", res.message || "লগ লোড করা যায়নি।");
      }
    });
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs({ page: 1 });
  };

  const handleResetFilters = () => {
    setSearch("");
    setSelectedUser("ALL");
    setSelectedAction("ALL");
    setSelectedModule("ALL");
    setPage(1);
    loadLogs({
      search: "",
      userEmail: "ALL",
      action: "ALL",
      module: "ALL",
      page: 1,
    });
  };

  const handleClearLogs = () => {
    startTransition(async () => {
      const res = await clearActivityLogsAction();
      if (res.success) {
        setShowClearModal(false);
        showToast("success", res.message);
        const refreshed = await fetchActivityLogsAction({ page: 1, limit: data.limit || 25 });
        if (refreshed.success && refreshed.data) {
          setData(refreshed.data);
          setPage(1);
        }
      } else {
        showToast("error", res.message || "লগ মুছা যায়নি।");
      }
    });
  };

  const mergedActions = Array.from(
    new Set([...KNOWN_ACTIONS, ...(data.filterOptions.actions || [])])
  );
  const mergedModules = Array.from(
    new Set([...KNOWN_MODULES, ...(data.filterOptions.modules || [])])
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    selectedUser !== "ALL" ||
    selectedAction !== "ALL" ||
    selectedModule !== "ALL";

  const totalPages = Math.max(1, Math.ceil(data.totalFiltered / (data.limit || 25)));
  const startRow = data.totalFiltered === 0 ? 0 : (page - 1) * (data.limit || 25) + 1;
  const endRow = Math.min(data.totalFiltered, page * (data.limit || 25));

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 px-5 py-3.5 rounded-xl shadow-xl text-sm font-semibold z-50 text-white flex items-center gap-2 ${
            toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-800 leading-tight">
              User Activity Logs &amp; History
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time audit trail of user logins, logouts, notices, projects, and system changes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={isPending}
            onClick={() => loadLogs()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 font-bangla"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`} />
            রিফ্রেশ
          </button>

          <button
            type="button"
            disabled={isPending || data.stats.totalLogs === 0}
            onClick={() => setShowClearModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-40 font-bangla"
          >
            <Trash2 className="w-3.5 h-3.5" />
            সকল লগ মুছুন
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Total Recorded Logs
            </p>
            <p className="text-3xl font-black text-rose-600 mt-2">
              {data.stats.totalLogs.toLocaleString("en-US")}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Logins &amp; Sessions
            </p>
            <p className="text-3xl font-black text-sky-600 mt-2">
              {data.stats.authSessionCount.toLocaleString("en-US")}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Data Modifications
            </p>
            <p className="text-3xl font-black text-amber-600 mt-2">
              {data.stats.dataModificationCount.toLocaleString("en-US")}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Registered Users
            </p>
            <p className="text-3xl font-black text-emerald-700 mt-2">
              {data.stats.registeredUsersCount.toLocaleString("en-US")}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center gap-3"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, action, description..."
            className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-600 focus:bg-white rounded-xl pl-10 pr-8 py-2.5 text-xs font-semibold text-slate-800 outline-none transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 p-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Users Dropdown */}
          <div className="relative flex items-center">
            <Users className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
            <select
              value={selectedUser}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedUser(val);
                loadLogs({ userEmail: val, page: 1 });
              }}
              className="bg-slate-50 border border-slate-200 focus:border-emerald-600 focus:bg-white rounded-xl pl-8 pr-7 py-2.5 text-xs font-bold text-slate-700 outline-none cursor-pointer transition"
            >
              <option value="ALL">All System Users</option>
              {data.filterOptions.users.map((u) => (
                <option key={u.email} value={u.email}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          {/* Actions Dropdown */}
          <div className="relative flex items-center">
            <Zap className="w-3.5 h-3.5 text-amber-500 absolute left-3 pointer-events-none" />
            <select
              value={selectedAction}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedAction(val);
                loadLogs({ action: val, page: 1 });
              }}
              className="bg-slate-50 border border-slate-200 focus:border-emerald-600 focus:bg-white rounded-xl pl-8 pr-7 py-2.5 text-xs font-bold text-slate-700 outline-none cursor-pointer transition"
            >
              <option value="ALL">All Actions</option>
              {mergedActions.map((act) => (
                <option key={act} value={act}>
                  {act.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Modules Dropdown */}
          <div className="relative flex items-center">
            <Layers className="w-3.5 h-3.5 text-sky-500 absolute left-3 pointer-events-none" />
            <select
              value={selectedModule}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedModule(val);
                loadLogs({ module: val, page: 1 });
              }}
              className="bg-slate-50 border border-slate-200 focus:border-emerald-600 focus:bg-white rounded-xl pl-8 pr-7 py-2.5 text-xs font-bold text-slate-700 outline-none cursor-pointer transition"
            >
              <option value="ALL">All Modules</option>
              {mergedModules.map((mod) => (
                <option key={mod} value={mod}>
                  {mod}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#146c43] hover:bg-[#0f5132] !text-white font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer border-0 disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Filter className="w-3.5 h-3.5" />
            )}
            Filter
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition cursor-pointer border-0"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-w-0 w-full">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-[#146c43] text-white text-[11px] font-extrabold uppercase tracking-wider">
                <th className="py-3.5 px-4 w-12 text-center">#</th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4 text-center">Role</th>
                <th className="py-3.5 px-4 text-center">Action</th>
                <th className="py-3.5 px-4 text-center">Module</th>
                <th className="py-3.5 px-4">Activity Description</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Date &amp; Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data.logs.length > 0 ? (
                data.logs.map((log, idx) => {
                  const rowNum = (page - 1) * (data.limit || 25) + idx + 1;
                  const initial = (log.userName || log.userEmail || "U")
                    .substring(0, 1)
                    .toUpperCase();
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/80 transition"
                    >
                      <td className="py-3.5 px-4 text-center font-bold text-slate-500">
                        {rowNum}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#0f766e] text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate">
                              {log.userName}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {log.userEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {renderRoleBadge(log.userRole)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {renderActionBadge(log.action)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold whitespace-nowrap">
                          {log.module}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-700 font-medium leading-relaxed max-w-[440px]">
                        {log.description}
                      </td>

                      <td className="py-3.5 px-4 text-right text-slate-500 font-semibold whitespace-nowrap">
                        {formatDhakaDateTime(log.createdAt)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="py-16 px-4 text-center text-slate-400 font-semibold text-sm"
                  >
                    {hasActiveFilters
                      ? "No activity logs match your selected filters."
                      : "No user activity logs recorded yet. Logins, notice updates, and system changes will appear here automatically."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-slate-500">
          <span>
            Showing <strong className="text-slate-700">{startRow}</strong> –{" "}
            <strong className="text-slate-700">{endRow}</strong> of{" "}
            <strong className="text-slate-700">{data.totalFiltered}</strong> log entries
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isPending}
              onClick={() => loadLogs({ page: page - 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isPending}
              onClick={() => loadLogs({ page: page + 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Clear All Logs Confirmation Modal */}
      {showClearModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowClearModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-800 font-bangla">
              সকল ইউজার লগ মুছে ফেলতে চান?
            </h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed font-bangla">
              এই কাজটি করলে রেকর্ডকৃত সকল <strong>{data.stats.totalLogs}</strong>টি লগ হিস্ট্রি স্থায়ীভাবে মুছে যাবে এবং পুনরায় ফিরিয়ে আনা যাবে না।
            </p>
            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer border-0 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleClearLogs}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 !text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer border-0 disabled:opacity-50 transition font-bangla"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                হ্যাঁ, সব মুছুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
