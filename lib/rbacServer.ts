import prisma from "@/lib/prisma";
import {
  ALL_ADMIN_MENU_KEYS,
  AdminMenuKey,
  AppRole,
  getDefaultMenusForRole,
  normalizeAllowedMenus,
  normalizeAppRole,
} from "@/lib/rbacConfig";

export interface UserAccessRecord {
  userId: string;
  accessRole: AppRole;
  allowedMenus: AdminMenuKey[];
  isSuperAdmin: boolean;
}

export interface SuperAdminBootstrapState {
  isLocked: boolean;
  hasSuperAdmin: boolean;
  superAdminUserId: string | null;
  canBootstrap: boolean;
}

let tablesReadyPromise: Promise<void> | null = null;

/**
 * Auto-creates MySQL RBAC tables on first use (no manual Prisma schema migration
 * required when deploying to VPS, keeping existing `users` table 100% compatible).
 */
export async function ensureRbacTables(): Promise<void> {
  if (!tablesReadyPromise) {
    tablesReadyPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS user_access_controls (
          userId VARCHAR(191) NOT NULL PRIMARY KEY,
          accessRole VARCHAR(32) NOT NULL DEFAULT 'STAFF',
          allowedMenus TEXT NOT NULL,
          isSuperAdmin TINYINT(1) NOT NULL DEFAULT 0,
          createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS system_rbac_state (
          id INT NOT NULL PRIMARY KEY,
          superAdminLocked TINYINT(1) NOT NULL DEFAULT 0,
          superAdminUserId VARCHAR(191) NULL,
          lockedAt DATETIME(3) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    })().catch((err) => {
      tablesReadyPromise = null;
      throw err;
    });
  }
  await tablesReadyPromise;
}

function parseMenusJson(raw: string | null | undefined, role: AppRole): AdminMenuKey[] {
  if (role === "SUPER_ADMIN") {
    return [...ALL_ADMIN_MENU_KEYS];
  }
  if (!raw) {
    return getDefaultMenusForRole(role);
  }
  try {
    const parsed = JSON.parse(raw);
    return normalizeAllowedMenus(parsed, role);
  } catch {
    return getDefaultMenusForRole(role);
  }
}

export async function getUserAccessControl(
  userId: string,
  fallbackDbRole?: string | null
): Promise<UserAccessRecord> {
  await ensureRbacTables();

  const rows = await prisma.$queryRaw<
    Array<{
      userId: string;
      accessRole: string;
      allowedMenus: string;
      isSuperAdmin: number | boolean;
    }>
  >`
    SELECT userId, accessRole, allowedMenus, isSuperAdmin
    FROM user_access_controls
    WHERE userId = ${userId}
    LIMIT 1
  `;

  if (rows.length > 0) {
    const row = rows[0];
    const isSuper = Boolean(row.isSuperAdmin) || row.accessRole === "SUPER_ADMIN";
    const accessRole: AppRole = isSuper
      ? "SUPER_ADMIN"
      : normalizeAppRole(row.accessRole, fallbackDbRole);

    return {
      userId,
      accessRole,
      allowedMenus: parseMenusJson(row.allowedMenus, accessRole),
      isSuperAdmin: isSuper,
    };
  }

  // Fallback for legacy users created before RBAC controls were initialized
  const fallbackRole: AppRole =
    (fallbackDbRole || "").toUpperCase() === "ADMIN" ? "ADMIN" : "STAFF";

  return {
    userId,
    accessRole: fallbackRole,
    allowedMenus: getDefaultMenusForRole(fallbackRole),
    isSuperAdmin: false,
  };
}

export async function getAllUserAccessControlsMap(): Promise<
  Map<string, UserAccessRecord>
> {
  await ensureRbacTables();

  const rows = await prisma.$queryRaw<
    Array<{
      userId: string;
      accessRole: string;
      allowedMenus: string;
      isSuperAdmin: number | boolean;
    }>
  >`
    SELECT userId, accessRole, allowedMenus, isSuperAdmin
    FROM user_access_controls
  `;

  const map = new Map<string, UserAccessRecord>();
  for (const row of rows) {
    const isSuper = Boolean(row.isSuperAdmin) || row.accessRole === "SUPER_ADMIN";
    const accessRole: AppRole = isSuper
      ? "SUPER_ADMIN"
      : normalizeAppRole(row.accessRole);

    map.set(row.userId, {
      userId: row.userId,
      accessRole,
      allowedMenus: parseMenusJson(row.allowedMenus, accessRole),
      isSuperAdmin: isSuper,
    });
  }
  return map;
}

export async function upsertUserAccessControl(
  userId: string,
  accessRole: AppRole,
  allowedMenus: AdminMenuKey[],
  isSuperAdmin = false
): Promise<void> {
  await ensureRbacTables();

  const finalIsSuper = isSuperAdmin || accessRole === "SUPER_ADMIN";
  const finalRole: AppRole = finalIsSuper ? "SUPER_ADMIN" : accessRole;
  const finalMenus = normalizeAllowedMenus(allowedMenus, finalRole);
  const menusJson = JSON.stringify(finalMenus);
  const superFlag = finalIsSuper ? 1 : 0;

  await prisma.$executeRaw`
    INSERT INTO user_access_controls (userId, accessRole, allowedMenus, isSuperAdmin)
    VALUES (${userId}, ${finalRole}, ${menusJson}, ${superFlag})
    ON DUPLICATE KEY UPDATE
      accessRole = VALUES(accessRole),
      allowedMenus = VALUES(allowedMenus),
      isSuperAdmin = VALUES(isSuperAdmin)
  `;
}

export async function deleteUserAccessControl(userId: string): Promise<void> {
  await ensureRbacTables();

  await prisma.$executeRaw`
    DELETE FROM user_access_controls
    WHERE userId = ${userId} AND isSuperAdmin = 0
  `;
}

export async function getSuperAdminBootstrapState(): Promise<SuperAdminBootstrapState> {
  await ensureRbacTables();

  const stateRows = await prisma.$queryRaw<
    Array<{
      superAdminLocked: number | boolean;
      superAdminUserId: string | null;
    }>
  >`
    SELECT superAdminLocked, superAdminUserId
    FROM system_rbac_state
    WHERE id = 1
    LIMIT 1
  `;

  const superRows = await prisma.$queryRaw<Array<{ userId: string }>>`
    SELECT userId
    FROM user_access_controls
    WHERE isSuperAdmin = 1 OR accessRole = 'SUPER_ADMIN'
    LIMIT 1
  `;

  const isLocked =
    stateRows.length > 0 && Boolean(stateRows[0].superAdminLocked);
  const hasSuperAdmin = superRows.length > 0;
  const superAdminUserId =
    superRows[0]?.userId || stateRows[0]?.superAdminUserId || null;

  return {
    isLocked,
    hasSuperAdmin,
    superAdminUserId,
    canBootstrap: !isLocked && !hasSuperAdmin,
  };
}

/**
 * Atomically claims the permanent one-time Super Admin creation lock via PRIMARY KEY id = 1.
 * Returns true if lock was successfully acquired, false if already locked.
 */
export async function acquireOneTimeSuperAdminLock(): Promise<boolean> {
  await ensureRbacTables();
  try {
    await prisma.$executeRaw`
      INSERT INTO system_rbac_state (id, superAdminLocked, superAdminUserId, lockedAt)
      VALUES (1, 1, 'INITIALIZING', NOW(3))
    `;
    return true;
  } catch {
    return false;
  }
}

export async function finalizeOneTimeSuperAdminLock(
  superAdminUserId: string
): Promise<void> {
  await ensureRbacTables();
  await prisma.$executeRaw`
    UPDATE system_rbac_state
    SET superAdminUserId = ${superAdminUserId}, superAdminLocked = 1, lockedAt = NOW(3)
    WHERE id = 1
  `;
}

export async function rollbackInitializingSuperAdminLock(): Promise<void> {
  await ensureRbacTables();
  await prisma.$executeRaw`
    DELETE FROM system_rbac_state
    WHERE id = 1 AND superAdminUserId = 'INITIALIZING'
  `;
}

export async function checkSessionMenuAccess(
  session: any,
  menuKey: AdminMenuKey
): Promise<{
  allowed: boolean;
  isSuperAdmin: boolean;
  allowedMenus: AdminMenuKey[];
}> {
  const userId = session?.user?.id as string | undefined;
  if (!userId) {
    return { allowed: false, isSuperAdmin: false, allowedMenus: [] };
  }
  const access = await getUserAccessControl(userId, session?.user?.role);
  const allowed =
    access.isSuperAdmin || access.allowedMenus.includes(menuKey);
  return {
    allowed,
    isSuperAdmin: access.isSuperAdmin,
    allowedMenus: access.allowedMenus,
  };
}

