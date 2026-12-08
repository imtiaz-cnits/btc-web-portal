"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";
import { getUserAccessControl } from "@/lib/rbacServer";
import {
  ActivityLogQueryFilters,
  ActivityLogsResponse,
  clearAllActivityLogs,
  getActivityLogs,
  logSessionActivity,
} from "@/lib/activityLogger";

async function verifySuperAdminSession() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!dbUser) return null;

  const access = await getUserAccessControl(dbUser.id, dbUser.role);
  if (!access.isSuperAdmin) return null;

  return { session, dbUser, access };
}

/**
 * Records a LOGOUT event for the currently signed-in user before NextAuth signOut runs.
 */
export async function recordLogoutActivity(): Promise<{ success: boolean }> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return { success: false };
    const name = session.user.name || session.user.email || "User";
    const email = session.user.email || "";
    await logSessionActivity(session, {
      action: "LOGOUT",
      module: "Auth & Sessions",
      description: `User "${name}" (${email}) logged out of the admin portal`,
    });
    return { success: true };
  } catch (err) {
    console.error("recordLogoutActivity error:", err);
    return { success: false };
  }
}

/**
 * Super Admin ONLY: Fetch filtered & paginated user activity logs.
 */
export async function fetchActivityLogsAction(
  filters: ActivityLogQueryFilters = {}
): Promise<{ success: boolean; data?: ActivityLogsResponse; message?: string }> {
  const ctx = await verifySuperAdminSession();
  if (!ctx) {
    return {
      success: false,
      message: "Unauthorized! Only Super Admin can view user activity logs.",
    };
  }

  try {
    const data = await getActivityLogs(filters);
    return { success: true, data };
  } catch (err: any) {
    console.error("fetchActivityLogsAction error:", err);
    return {
      success: false,
      message: err?.message || "Failed to load activity logs.",
    };
  }
}

/**
 * Super Admin ONLY: Clear all recorded activity logs.
 */
export async function clearActivityLogsAction(): Promise<{
  success: boolean;
  message: string;
}> {
  const ctx = await verifySuperAdminSession();
  if (!ctx) {
    return {
      success: false,
      message: "Unauthorized! Only Super Admin can clear activity logs.",
    };
  }

  try {
    await clearAllActivityLogs();
    revalidatePath("/admin/logs");
    return {
      success: true,
      message: "সকল ইউজার লগ সফলভাবে মুছে ফেলা হয়েছে।",
    };
  } catch (err: any) {
    console.error("clearActivityLogsAction error:", err);
    return {
      success: false,
      message: err?.message || "Failed to clear activity logs.",
    };
  }
}
