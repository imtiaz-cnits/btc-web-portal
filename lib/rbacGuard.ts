import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  ALL_ADMIN_MENU_KEYS,
  AdminMenuKey,
  getDefaultMenusForRole,
  getFirstAllowedMenuHref,
  normalizeAppRole,
} from "@/lib/rbacConfig";

export async function getSessionMenuAccess() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return null;
  }

  const isSuperAdmin = Boolean((session.user as any).isSuperAdmin);
  const accessRole = normalizeAppRole(
    (session.user as any).accessRole,
    (session.user as any).role
  );
  const allowedMenus: AdminMenuKey[] = isSuperAdmin
    ? [...ALL_ADMIN_MENU_KEYS]
    : Array.isArray((session.user as any).allowedMenus)
      ? ((session.user as any).allowedMenus as AdminMenuKey[])
      : getDefaultMenusForRole(accessRole);

  return {
    session,
    isSuperAdmin,
    accessRole,
    allowedMenus,
  };
}

export async function enforceAdminMenuAccess(menuKey: AdminMenuKey) {
  const access = await getSessionMenuAccess();
  if (!access) {
    redirect("/admin/auth");
  }

  if (!access.isSuperAdmin && !access.allowedMenus.includes(menuKey)) {
    redirect(getFirstAllowedMenuHref(access.allowedMenus));
  }

  return access;
}
