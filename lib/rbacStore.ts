import prisma from "@/lib/prisma";
import {
  ALL_MENU_KEYS,
  AdminMenuKey,
  AppRole,
  getDefaultMenusForRole,
  normalizeAppRole,
  sanitizeMenuKeys,
} from "@/lib/rbac";

export interface UserAccessRecord {
  accessRole: AppRole;
  allowedMenus: AdminMenuKey[];
  isSuperAdmin: boolean;
}

interface RawAccessRow {
  userId: string;
  accessRole: string;
  allowedMenus: string;
  isSuperAdmin: number | boolean | bigint;
}

interface RawStateRow {
  id: number;
  superAdminLocked: number | boolean | bigint;
  superAdminUserId: string | null;
}

const globalForRbac = globalThis as unknown as {
  __rbacInitPromise?: Promise<void> | null;
};

function toBool(val: unknown): boolean {
  return val === true || Number(val) === 1;
}

function parseMenusJson(raw: string | null | undefined, role: AppRole): AdminMenuKey[] {
  if (role === "SUPER_ADMIN") {
    return [...ALL_MENU_KEYS];
  }
  if (!raw) {
    return getDefaultMenusForRole(role);
  }
  try {
    const parsed = JSON.parse(raw);
    return sanitizeMenuKeys(parsed, role);
  } catch {
    return getDefaultMenusForRole(role);
  }
}

/**
 * Ensures the lightweight RBAC metadata tables exist in MySQL automatically
 * on both local and live VPS servers without requiring manual Prisma schema migrations.
 */
export async function ensureRbacTables(): Promise<void> {
  if (!globalForRbac.__rbacInitPromise) {
    globalForRbac.__rbacInitPromise = (async () => {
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
      globalForRbac.__rbacInitPromise = null;
      throw err;
    });
  }
  return globalForRbac.__rbacInitPromise;
}

export async function getSuperAdminLockState(): Promise<{
  locked: boolean;
  superAdminUserId: string | null;
}> {
  await ensureRbacTables();

  const stateRows = await prisma.$queryRaw<RawStateRow[]>`
    SELECT id, superAdminLocked, superAdminUserId
    FROM system_rbac_state
    WHERE id = 1
    LIMIT 1
  `;

  if (stateRows.length > 0 && toBool(stateRows[0].superAdminLocked)) {
    return {
      locked: true,
      superAdminUserId: stateRows[0].superAdminUserId || null,
    };
  }

  const superRows = await prisma.$queryRaw<{ userId: string }[]>`
    SELECT userId
    FROM user_access_controls
    WHERE isSuperAdmin = 1 OR accessRole = 'SUPER_ADMIN'
    LIMIT 1
  `;

  if (superRows.length > 0) {
    // Sync lock table defensively if a super admin already exists
    try {
      await prisma.$executeRaw`
        INSERT IGNORE INTO system_rbac_state (id, superAdminLocked, superAdminUserId, lockedAt)
        VALUES (1, 1, ${superRows[0].userId}, NOW(3))
      `;
    } catch {
      // Ignore concurrent lock sync
    }
    return {
      locked: true,
      superAdminUserId: superRows[0].userId,
    };
  }

  return {
    locked: false,
    superAdminUserId: null,
  };
}

/**
 * Atomically claims the one-time Super Admin slot in MySQL (PRIMARY KEY id = 1).
 * Returns true if this call acquired the lock, or false if already locked.
 */
export async function claimOneTimeSuperAdminLock(): Promise<boolean> {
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

export async function finalizeOneTimeSuperAdminLock(userId: string): Promise<void> {
  await ensureRbacTables();
  await prisma.$executeRaw`
    UPDATE system_rbac_state
    SET superAdminUserId = ${userId}, superAdminLocked = 1, lockedAt = NOW(3)
    WHERE id = 1
  `;
}

export async function releasePendingSuperAdminLock(): Promise<void> {
  await ensureRbacTables();
  await prisma.$executeRaw`
    DELETE FROM system_rbac_state
    WHERE id = 1 AND superAdminUserId = 'INITIALIZING'
  `;
}

export async function getUserAccessControl(
  userId: string,
  dbRole?: string | null,
): Promise<UserAccessRecord> {
  await ensureRbacTables();

  const rows = await prisma.$queryRaw<RawAccessRow[]>`
    SELECT userId, accessRole, allowedMenus, isSuperAdmin
    FROM user_access_controls
    WHERE userId = ${userId}
    LIMIT 1
  `;

  if (rows.length > 0) {
    const row = rows[0];
    const isSuper = toBool(row.isSuperAdmin) || row.accessRole === "SUPER_ADMIN";
    const accessRole: AppRole = isSuper
      ? "SUPER_ADMIN"
      : normalizeAppRole(row.accessRole, dbRole);
    return {
      accessRole,
      allowedMenus: parseMenusJson(row.allowedMenus, accessRole),
      isSuperAdmin: isSuper,
    };
  }

  // Defensive check against lock table in case superAdminUserId matches
  const lockState = await getSuperAdminLockState();
  if (lockState.superAdminUserId && lockState.superAdminUserId === userId) {
    return {
      accessRole: "SUPER_ADMIN",
      allowedMenus: [...ALL_MENU_KEYS],
      isSuperAdmin: true,
    };
  }

  // Legacy existing users without an access row yet
  const fallbackRole = normalizeAppRole(null, dbRole);
  return {
    accessRole: fallbackRole,
    allowedMenus: getDefaultMenusForRole(fallbackRole),
    isSuperAdmin: false,
  };
}

export async function getAllUserAccessControls(): Promise<
  Map<string, UserAccessRecord>
> {
  await ensureRbacTables();

  const rows = await prisma.$queryRaw<RawAccessRow[]>`
    SELECT userId, accessRole, allowedMenus, isSuperAdmin
    FROM user_access_controls
  `;

  const map = new Map<string, UserAccessRecord>();
  for (const row of rows) {
    const isSuper = toBool(row.isSuperAdmin) || row.accessRole === "SUPER_ADMIN";
    const accessRole: AppRole = isSuper
      ? "SUPER_ADMIN"
      : normalizeAppRole(row.accessRole, null);
    map.set(row.userId, {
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
  isSuperAdmin = false,
): Promise<void> {
  await ensureRbacTables();

  const finalIsSuper = isSuperAdmin || accessRole === "SUPER_ADMIN";
  const finalRole: AppRole = finalIsSuper ? "SUPER_ADMIN" : accessRole;
  const finalMenus = sanitizeMenuKeys(allowedMenus, finalRole);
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
    WHERE userId = ${userId} AND isSuperAdmin = 0 AND accessRole != 'SUPER_ADMIN'
  `;
}
