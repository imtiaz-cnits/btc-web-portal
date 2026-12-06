import { redirect } from "next/navigation";
import { getSessionMenuAccess } from "@/lib/rbacGuard";
import { getFirstAllowedMenuHref } from "@/lib/rbacConfig";

export const revalidate = 0;

export default async function AdminPage() {
  const access = await getSessionMenuAccess();
  if (!access) {
    redirect("/admin/auth");
  }
  redirect(getFirstAllowedMenuHref(access.allowedMenus));
}
