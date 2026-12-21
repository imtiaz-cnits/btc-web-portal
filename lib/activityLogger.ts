import prisma from "@/lib/prisma";
import { v4 as uuidv4 } from "uuid";
import { getUserAccessControl } from "@/lib/rbacServer";
import { normalizeAppRole } from "@/lib/rbacConfig";

export type ActivityAction =
  | "LOGIN"
  | "LOGOUT"
  | "CREATE"
  | "EDIT"
  | "DELETE"
  | "PUBLISH"
  | "DRAFT"
  | "SCHEDULE"
  | "WINNER_DRAFT"
  | "WINNER_PUBLISH"
  | "PASSWORD_CHANGE"
  | "PROFILE_UPDATE"
  | "EMAIL_SENT";

export type ActivityModule =
  | "Auth & Sessions"
  | "EGP Notice"
  | "Projects"
  | "Gallery"
  | "User Roles"
  | "Profile";

export interface ActivityLogItem {
  id: string;
  userId: string | null;
  userName: string;
  userEmail: string;
  userRole: string;
  action: string;
  module: string;
  description: string;
  createdAt: string;
}

export interface ActivityLogQueryFilters {
  search?: string;
  userEmail?: string;
  action?: string;
  module?: string;
  page?: number;
  limit?: number;
}

export interface ActivityLogsResponse {
  logs: ActivityLogItem[];
  totalFiltered: number;
  page: number;
  limit: number;
  stats: {
    totalLogs: number;
    authSessionCount: number;
    dataModificationCount: number;
    registeredUsersCount: number;
  };
  filterOptions: {
    users: Array<{ name: string; email: string }>;
    actions: string[];
    modules: string[];
  };
}

let activityTableReadyPromise: Promise<void> | null = null;

/**
 * Auto-creates the `user_activity_logs` MySQL table on first use (no manual Prisma
 * migration needed when deploying to live VPS, matching the RBAC server pattern).
 */
export async function ensureActivityLogsTable(): Promise<void> {
  if (!activityTableReadyPromise) {
    activityTableReadyPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS user_activity_logs (
          id VARCHAR(64) NOT NULL PRIMARY KEY,
          userId VARCHAR(191) NULL,
          userName VARCHAR(255) NOT NULL,
          userEmail VARCHAR(255) NOT NULL,
          userRole VARCHAR(32) NOT NULL DEFAULT 'STAFF',
          action VARCHAR(48) NOT NULL,
          module VARCHAR(64) NOT NULL,
          description TEXT NOT NULL,
          createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          INDEX idx_activity_created_at (createdAt),
          INDEX idx_activity_user_email (userEmail),
          INDEX idx_activity_action (action),
          INDEX idx_activity_module (module)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    })().catch((err) => {
      activityTableReadyPromise = null;
      throw err;
    });
  }
  await activityTableReadyPromise;
}

/**
 * Safely records an activity log entry. Never throws so business operations are never disrupted.
 */
export async function logActivity(params: {
  userId?: string | null;
  userName: string;
  userEmail: string;
  userRole: string;
  action: ActivityAction;
  module: ActivityModule;
  description: string;
}): Promise<void> {
  try {
    await ensureActivityLogsTable();
    const id = uuidv4();
    const userId = params.userId || null;
    const userName = (params.userName || params.userEmail || "System User").slice(0, 255);
    const userEmail = (params.userEmail || "unknown@system").slice(0, 255);
    const userRole = (params.userRole || "STAFF").toUpperCase().slice(0, 32);
    const action = String(params.action).toUpperCase().slice(0, 48);
    const moduleName = String(params.module).slice(0, 64);
    const description = String(params.description || "").trim();

    await prisma.$executeRaw`
      INSERT INTO user_activity_logs (id, userId, userName, userEmail, userRole, action, module, description)
      VALUES (${id}, ${userId}, ${userName}, ${userEmail}, ${userRole}, ${action}, ${moduleName}, ${description})
    `;
  } catch (err) {
    console.error("Activity log write failed:", err);
  }
}

/**
 * Convenience helper that resolves the authenticated session user's true DB name, email, and RBAC role
 * before logging an activity entry.
 */
export async function logSessionActivity(
  session: any,
  params: {
    action: ActivityAction;
    module: ActivityModule;
    description: string;
  }
): Promise<void> {
  try {
    const sessionUser = session?.user as any;
    if (!sessionUser) return;

    const userId: string | null = sessionUser.id || null;
    let userName: string = sessionUser.name || sessionUser.email || "User";
    let userEmail: string = sessionUser.email || "unknown@system";
    let userRole: string = sessionUser.isSuperAdmin
      ? "SUPER_ADMIN"
      : normalizeAppRole(sessionUser.accessRole, sessionUser.role);

    if (userId) {
      try {
        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, email: true, role: true },
        });
        if (dbUser) {
          userName = dbUser.name || userName;
          userEmail = dbUser.email || userEmail;
          const access = await getUserAccessControl(userId, dbUser.role);
          userRole = access.isSuperAdmin ? "SUPER_ADMIN" : access.accessRole;
        }
      } catch {
        // Use session values as fallback
      }
    }

    await logActivity({
      userId,
      userName,
      userEmail,
      userRole,
      action: params.action,
      module: params.module,
      description: params.description,
    });
  } catch (err) {
    console.error("logSessionActivity error:", err);
  }
}

export async function getActivityLogs(
  filters: ActivityLogQueryFilters = {}
): Promise<ActivityLogsResponse> {
  await ensureActivityLogsTable();

  const search = (filters.search || "").trim();
  const userEmail = (filters.userEmail || "").trim();
  const action = (filters.action || "").trim().toUpperCase();
  const moduleName = (filters.module || "").trim();
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(10, Number(filters.limit) || 25));
  const offset = (page - 1) * limit;

  const whereClauses: string[] = [];
  const params: any[] = [];

  if (search) {
    const likeTerm = `%${search}%`;
    whereClauses.push(
      "(userName LIKE ? OR userEmail LIKE ? OR action LIKE ? OR module LIKE ? OR description LIKE ?)"
    );
    params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
  }
  if (userEmail && userEmail !== "ALL") {
    whereClauses.push("userEmail = ?");
    params.push(userEmail);
  }
  if (action && action !== "ALL") {
    whereClauses.push("action = ?");
    params.push(action);
  }
  if (moduleName && moduleName !== "ALL") {
    whereClauses.push("module = ?");
    params.push(moduleName);
  }

  const whereSql =
    whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const [
    rawLogs,
    filteredCountRows,
    statsRows,
    registeredUsersCount,
    distinctUsersRows,
    distinctActionsRows,
    distinctModulesRows,
    allDbUsers,
  ] = await Promise.all([
    prisma.$queryRawUnsafe<
      Array<{
        id: string;
        userId: string | null;
        userName: string;
        userEmail: string;
        userRole: string;
        action: string;
        module: string;
        description: string;
        createdAt: Date | string;
      }>
    >(
      `SELECT id, userId, userName, userEmail, userRole, action, module, description, createdAt
       FROM user_activity_logs
       ${whereSql}
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      ...params,
      limit,
      offset
    ),
    prisma.$queryRawUnsafe<Array<{ total: bigint | number }>>(
      `SELECT COUNT(*) AS total FROM user_activity_logs ${whereSql}`,
      ...params
    ),
    prisma.$queryRawUnsafe<
      Array<{
        totalLogs: bigint | number;
        authSessionCount: bigint | number;
        dataModificationCount: bigint | number;
      }>
    >(`
      SELECT
        COUNT(*) AS totalLogs,
        SUM(CASE WHEN action IN ('LOGIN', 'LOGOUT') THEN 1 ELSE 0 END) AS authSessionCount,
        SUM(CASE WHEN action NOT IN ('LOGIN', 'LOGOUT') THEN 1 ELSE 0 END) AS dataModificationCount
      FROM user_activity_logs
    `),
    prisma.user.count(),
    prisma.$queryRawUnsafe<Array<{ userName: string; userEmail: string }>>(`
      SELECT DISTINCT userEmail, MAX(userName) AS userName
      FROM user_activity_logs
      GROUP BY userEmail
      ORDER BY userName ASC
    `),
    prisma.$queryRawUnsafe<Array<{ action: string }>>(`
      SELECT DISTINCT action FROM user_activity_logs ORDER BY action ASC
    `),
    prisma.$queryRawUnsafe<Array<{ module: string }>>(`
      SELECT DISTINCT module FROM user_activity_logs ORDER BY module ASC
    `),
    prisma.user.findMany({
      select: { name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const userMap = new Map<string, { name: string; email: string }>();
  for (const u of allDbUsers) {
    userMap.set(u.email.toLowerCase(), { name: u.name || u.email, email: u.email });
  }
  for (const u of distinctUsersRows) {
    if (!userMap.has(u.userEmail.toLowerCase())) {
      userMap.set(u.userEmail.toLowerCase(), {
        name: u.userName || u.userEmail,
        email: u.userEmail,
      });
    }
  }

  const statRow = statsRows[0];

  return {
    logs: rawLogs.map((row) => ({
      id: row.id,
      userId: row.userId || null,
      userName: row.userName,
      userEmail: row.userEmail,
      userRole: row.userRole,
      action: row.action,
      module: row.module,
      description: row.description,
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : new Date(row.createdAt).toISOString(),
    })),
    totalFiltered: Number(filteredCountRows[0]?.total || 0),
    page,
    limit,
    stats: {
      totalLogs: Number(statRow?.totalLogs || 0),
      authSessionCount: Number(statRow?.authSessionCount || 0),
      dataModificationCount: Number(statRow?.dataModificationCount || 0),
      registeredUsersCount,
    },
    filterOptions: {
      users: Array.from(userMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
      actions: distinctActionsRows.map((r) => r.action),
      modules: distinctModulesRows.map((r) => r.module),
    },
  };
}

export async function clearAllActivityLogs(): Promise<void> {
  await ensureActivityLogsTable();
  await prisma.$executeRawUnsafe("DELETE FROM user_activity_logs");
}
