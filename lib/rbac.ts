export type AppRole = "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "STAFF";
export type AssignableRole = "ADMIN" | "MANAGER" | "STAFF";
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

export const ALL_ADMIN_MENUS: AdminMenuDefinition[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/admin/dashboard",
    description: "Overview statistics & recent notices summary",
  },
  {
    key: "egp-notices",
    label: "EGP Notice",
    href: "/admin/egp-notices",
    description: "Manage Live LTM, OTM, Pending, Winners & Draft notices",
  },
  {
    key: "projects",
    label: "Projects",
    href: "/admin/projects",
    description: "Add, edit & manage website portfolio projects",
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
    description: "View user accounts & role assignments",
  },
  {
    key: "profile",
    label: "Profile",
    href: "/admin/profile",
    description: "View and update own profile image & name",
  },
];

export const ALL_MENU_KEYS: AdminMenuKey[] = ALL_ADMIN_MENUS.map((m) => m.key);

export const ASSIGNABLE_ROLES: {
  value: AssignableRole;
  label: string;
  description: string;
}[] = [
  {
    value: "ADMIN",
    label: "Admin",
    description: "Broad portal management access (cannot manage users)",
  },
  {
    value: "MANAGER",
    label: "Manager",
    description: "Manage notices & projects based on granted menus",
  },
  {
    value: "STAFF",
    label: "Staff",
    description: "Standard staff access for assigned dashboard menus",
  },
];

const VALID_MENU_SET = new Set<string>(ALL_MENU_KEYS);
const VALID_APP_ROLES = new Set<string>([
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "STAFF",
]);

export function getDefaultMenusForRole(role: AppRole): AdminMenuKey[] {
  switch (role) {
    case "SUPER_ADMIN":
      return [...ALL_MENU_KEYS];
    case "ADMIN":
      return ["dashboard", "egp-notices", "projects", "gallery", "roles", "profile"];
    case "MANAGER":
      return ["dashboard", "egp-notices", "projects", "gallery", "profile"];
    case "STAFF":
    default:
      return ["dashboard", "egp-notices", "profile"];
  }
}

export function normalizeAppRole(
  accessRole?: string | null,
  dbRole?: string | null,
): AppRole {
  const upper = (accessRole || "").toUpperCase();
  if (VALID_APP_ROLES.has(upper)) {
    return upper as AppRole;
  }
  return (dbRole || "").toUpperCase() === "ADMIN" ? "ADMIN" : "STAFF";
}

export function isAssignableRole(role: string): role is AssignableRole {
  return role === "ADMIN" || role === "MANAGER" || role === "STAFF";
}

export function sanitizeMenuKeys(
  rawMenus: unknown,
  role: AppRole,
): AdminMenuKey[] {
  if (role === "SUPER_ADMIN") {
    return [...ALL_MENU_KEYS];
  }
  if (!Array.isArray(rawMenus)) {
    return getDefaultMenusForRole(role);
  }
  const unique = new Set<AdminMenuKey>();
  for (const item of rawMenus) {
    if (typeof item === "string" && VALID_MENU_SET.has(item)) {
      unique.add(item as AdminMenuKey);
    }
  }
  // Keep deterministic menu order
  return ALL_MENU_KEYS.filter((k) => unique.has(k));
}

export function getMenuKeyForPathname(pathname: string): AdminMenuKey | null {
  if (!pathname) return null;
  if (
    pathname === "/admin/dashboard" ||
    pathname.startsWith("/admin/dashboard/")
  ) {
    return "dashboard";
  }
  if (
    pathname === "/admin/egp-notices" ||
    pathname.startsWith("/admin/egp-notices/")
  ) {
    return "egp-notices";
  }
  if (
    pathname === "/admin/projects" ||
    pathname.startsWith("/admin/projects/")
  ) {
    return "projects";
  }
  if (
    pathname === "/admin/gallery" ||
    pathname.startsWith("/admin/gallery/")
  ) {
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

export function getFirstAllowedHref(allowedMenus: AdminMenuKey[]): string {
  const match = ALL_ADMIN_MENUS.find((m) => allowedMenus.includes(m.key));
  return match ? match.href : "/admin/profile";
}

export function formatRoleLabel(role: string): string {
  switch ((role || "").toUpperCase()) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    case "MANAGER":
      return "Manager";
    case "STAFF":
    case "USER":
      return "Staff";
    default:
      return role || "Staff";
  }
}

export function roleSortPriority(role: string): number {
  switch ((role || "").toUpperCase()) {
    case "SUPER_ADMIN":
      return 0;
    case "ADMIN":
      return 1;
    case "MANAGER":
      return 2;
    case "STAFF":
    case "USER":
    default:
      return 3;
  }
}
