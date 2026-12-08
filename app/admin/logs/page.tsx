import { redirect } from "next/navigation";
import { getSessionMenuAccess } from "@/lib/rbacGuard";
import { getFirstAllowedMenuHref } from "@/lib/rbacConfig";
import { getActivityLogs } from "@/lib/activityLogger";
import ActivityLogsClient from "./ActivityLogsClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminUserLogsPage() {
  const access = await getSessionMenuAccess();
  if (!access) {
    redirect("/admin/auth");
  }

  // Strictly accessible ONLY to Super Admin
  if (!access.isSuperAdmin) {
    redirect(getFirstAllowedMenuHref(access.allowedMenus));
  }

  const initialData = await getActivityLogs({ page: 1, limit: 25 });

  return <ActivityLogsClient initialData={initialData} />;
}
