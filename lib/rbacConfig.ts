export type AppRole = "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "STAFF";

export type CreatableAppRole = Exclude<AppRole, "SUPER_ADMIN">;

export type AdminMenuKey =
  | "dashboard"
  | "egp-notices"
  | "projects"
  | "gallery"
  | "roles"
  | "profile";

export interface AdminMenuDefinition {
  key: AdminMenuKey;
  label: string;
  href: string;
  description: string;
}

export const ADMIN_MENU_ITEMS: AdminMenuDefinition[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/admin/dashboard",
    description: "Overview stats and recent activity",
  },
  {
    key: "egp-notices",
    label: "EGP Notice",
    href: "/admin/egp-notices",
    description: "Add, edit, publish and manage tender notices",
  },
  {
    key: "projects",
    label: "Projects",
    href: "/admin/projects",
    description: "Manage showcase projects on the website",
  },
  {
    key: "gallery",
    label: "Gallery",
    href: "/admin/gallery",
    description: "Manage About page gallery section, title, tag & images",
  },
  {
    key: "roles",
    label: "Manage Roles",
    href: "/admin/roles",
    description: "View portal user roles and access list",
  },
  {
    key: "profile",
    label: "Profile",
    href: "/admin/profile",
    description: "View and update own profile information",
  },
];

export const ALL_ADMIN_MENU_KEYS: AdminMenuKey[] = ADMIN_MENU_ITEMS.map(
  (m) => m.key
);

const VALID_MENU_SET = new Set<string>(ALL_ADMIN_MENU_KEYS);

export const CREATABLE_ROLES: {
  value: CreatableAppRole;
  label: string;
  description: string;
}[] = [
  {
    value: "ADMIN",
    label: "Admin",
    description: "Administrative operations with assigned menus",
  },
  {
    value: "MANAGER",
    label: "Manager",
    description: "Notice & project management access",
  },
  {
    value: "STAFF",
    label: "Staff",
    description: "Daily operational tasks with selected menus",
  },
];

export function normalizeAppRole(
  rawRole: string | null | undefined,
  fallbackDbRole?: string | null
): AppRole {
  const upper = (rawRole || "").toUpperCase();
  if (
    upper === "SUPER_ADMIN" ||
    upper === "ADMIN" ||
    upper === "MANAGER" ||
    upper === "STAFF"
  ) {
    return upper;
  }
  if ((fallbackDbRole || "").toUpperCase() === "ADMIN") {
    return "ADMIN";
  }
  return "STAFF";
}

export function getDefaultMenusForRole(role: AppRole): AdminMenuKey[] {
  switch (role) {
    case "SUPER_ADMIN":
      return [...ALL_ADMIN_MENU_KEYS];
    case "ADMIN":
      return ["dashboard", "egp-notices", "projects", "gallery", "roles", "profile"];
    case "MANAGER":
      return ["dashboard", "egp-notices", "projects", "gallery", "profile"];
    case "STAFF":
    default:
      return ["dashboard", "egp-notices", "profile"];
  }
}

export function normalizeAllowedMenus(
  rawMenus: unknown,
  role: AppRole
): AdminMenuKey[] {
  if (role === "SUPER_ADMIN") {
    return [...ALL_ADMIN_MENU_KEYS];
  }

  if (!Array.isArray(rawMenus)) {
    return getDefaultMenusForRole(role);
  }

  const deduped: AdminMenuKey[] = [];
  for (const item of rawMenus) {
    if (typeof item === "string" && VALID_MENU_SET.has(item)) {
      const key = item as AdminMenuKey;
      if (!deduped.includes(key)) {
        deduped.push(key);
      }
    }
  }
  return deduped;
}

export function getMenuKeyForPathname(pathname: string): AdminMenuKey | null {
  if (!pathname) return null;
  if (pathname === "/admin/dashboard" || pathname.startsWith("/admin/dashboard/")) {
    return "dashboard";
  }
  if (pathname === "/admin/egp-notices" || pathname.startsWith("/admin/egp-notices/")) {
    return "egp-notices";
  }
  if (pathname === "/admin/projects" || pathname.startsWith("/admin/projects/")) {
    return "projects";
  }
  if (pathname === "/admin/gallery" || pathname.startsWith("/admin/gallery/")) {
    return "gallery";
  }
  if (pathname === "/admin/roles" || pathname.startsWith("/admin/roles/")) {
    return "roles";
  }
  if (pathname === "/admin/profile" || pathname.startsWith("/admin/profile/")) {
    return "profile";
  }
  return null;
}

export function getFirstAllowedMenuHref(allowedMenus: AdminMenuKey[]): string {
  for (const item of ADMIN_MENU_ITEMS) {
    if (allowedMenus.includes(item.key)) {
      return item.href;
    }
  }
  return "/admin/profile";
}

export function isStaffRole(
  role: string | null | undefined,
  isSuperAdmin?: boolean
): boolean {
  if (isSuperAdmin) return false;
  return (role || "").toUpperCase() === "STAFF";
}

export function getRoleDisplayLabel(role: string | null | undefined): string {
  switch ((role || "").toUpperCase()) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    case "MANAGER":
      return "Manager";
    case "STAFF":
      return "Staff";
    case "USER":
      return "Staff";
    default:
      return "Staff";
  }
}
