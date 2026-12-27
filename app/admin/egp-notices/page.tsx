import { Suspense } from "react";
import { getNotices } from "@/app/actions/notices";
import { enforceAdminMenuAccess } from "@/lib/rbacGuard";
import { ensureLegacyNoticesFivePmOnce } from "@/lib/ensureDefaultSubmissionTime";
import { readAllNoaAcceptEntries } from "@/lib/noaAcceptStore";
import type { NoaAcceptSavedEntry } from "@/lib/noaAcceptHelpers";
import AdminNoticesClient, { SerializedAdminNotice } from "./AdminNoticesClient";

export const dynamic = "force-dynamic";
export const revalidate = 0; // Live data

export default async function AdminNoticesPage({
  searchParams,
}: {
  searchParams: { search?: string; filter?: string; year?: string; page?: string; limit?: string };
}) {
  await enforceAdminMenuAccess("egp-notices");
  await ensureLegacyNoticesFivePmOnce();
  const [allNotices, initialNoaEntries] = await Promise.all([
    getNotices(),
    readAllNoaAcceptEntries().catch((err) => {
      console.error("Failed to preload NOA Accept entries:", err);
      return {} as Record<string, NoaAcceptSavedEntry>;
    }),
  ]);
  const nowIso = new Date().toISOString();

  const serializedNotices: SerializedAdminNotice[] = allNotices.map((n: any) => ({
    id: n.id,
    title: n.title,
    category: n.category,
    year: n.year ?? null,
    status: n.status,
    publishDate: n.publishDate ? new Date(n.publishDate).toISOString() : null,
    lastDate: n.lastDate ? new Date(n.lastDate).toISOString() : null,
    lotteryDate: n.lotteryDate ? new Date(n.lotteryDate).toISOString() : null,
    createdAt: n.createdAt ? new Date(n.createdAt).toISOString() : null,
    updatedAt: n.updatedAt ? new Date(n.updatedAt).toISOString() : null,
    type: n.type,
    content: n.content ?? null,
    filePath: n.filePath ?? null,
    tableData: n.tableData ?? null,
  }));

  const initialFilter = searchParams?.filter || "live-ltm";
  const initialSearch = searchParams?.search || "";
  const initialYear = searchParams?.year || "all";
  const initialPage = parseInt(searchParams?.page || "1", 10) || 1;
  const rawLimitParam = (searchParams?.limit || "").trim().toLowerCase();
  const initialLimit = parseInt(rawLimitParam || "10", 10) || 10;
  const initialNoaLimit: number | "all" =
    rawLimitParam === "all"
      ? "all"
      : rawLimitParam === "50"
        ? 50
        : rawLimitParam === "100"
          ? 100
          : 20;

  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm font-semibold">
          Loading notices...
        </div>
      }
    >
      <AdminNoticesClient
        initialNotices={serializedNotices}
        initialNoaEntries={initialNoaEntries}
        initialFilter={initialFilter}
        initialSearch={initialSearch}
        initialYear={initialYear}
        initialPage={initialPage}
        initialLimit={initialLimit}
        initialNoaLimit={initialNoaLimit}
        now={nowIso}
      />
    </Suspense>
  );
}
