import NoticeForm from "@/components/dashboard/NoticeForm";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { enforceAdminMenuAccess } from "@/lib/rbacGuard";

export const revalidate = 0;

export default async function AddNoticePage() {
  await enforceAdminMenuAccess("egp-notices");

  return (
    <div className="w-full space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <Link
          href="/admin/egp-notices"
          className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition flex items-center justify-center border-0"
        >
          <ArrowLeft className="w-4 h-4 text-white" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-800 leading-tight">
            Add New Tender Notice
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Publish a new procurement notification, file, or table grid.
          </p>
        </div>
      </div>

      <NoticeForm />
    </div>
  );
}
