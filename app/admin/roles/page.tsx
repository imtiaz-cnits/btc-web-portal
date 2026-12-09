import { redirect } from "next/navigation";
import { getUsersWithAccessData } from "@/app/actions/auth";
import { getFirstAllowedMenuHref } from "@/lib/rbacConfig";
import RolesClient from "./RolesClient";

export const revalidate = 0; // Fresh DB state on every visit

export default async function AdminRolesPage() {
  const data = await getUsersWithAccessData();

  // Enforce server-side menu access for Manage Roles
  if (
    !data.currentUser.isSuperAdmin &&
    !data.currentUser.allowedMenus.includes("roles")
  ) {
    redirect(getFirstAllowedMenuHref(data.currentUser.allowedMenus));
  }

  return (
    <RolesClient
      initialUsers={data.users}
      initialBootstrapState={data.bootstrapState}
      isCurrentUserSuperAdmin={data.currentUser.isSuperAdmin}
      currentUserAccessRole={data.currentUser.accessRole}
      isLegacyAdmin={data.currentUser.dbRole === "ADMIN"}
    />
  );
}
