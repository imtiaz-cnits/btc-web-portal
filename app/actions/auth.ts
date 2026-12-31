"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { signJWT } from "@/lib/jwt";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { uploadFile } from "@/lib/upload";
import {
  ALL_ADMIN_MENU_KEYS,
  AdminMenuKey,
  AppRole,
  CreatableAppRole,
  getDefaultMenusForRole,
  normalizeAllowedMenus,
  normalizeAppRole,
} from "@/lib/rbacConfig";
import {
  acquireOneTimeSuperAdminLock,
  deleteUserAccessControl,
  finalizeOneTimeSuperAdminLock,
  getAllUserAccessControlsMap,
  getSuperAdminBootstrapState,
  getUserAccessControl,
  rollbackInitializingSuperAdminLock,
  upsertUserAccessControl,
} from "@/lib/rbacServer";
import { logActivity } from "@/lib/activityLogger";

const ALLOWED_CREATABLE_ROLES = new Set<string>(["ADMIN", "MANAGER", "STAFF"]);

function canManagePortalUsers(access: {
  isSuperAdmin: boolean;
  accessRole: AppRole;
}): boolean {
  return access.isSuperAdmin || access.accessRole === "ADMIN";
}

export interface ManagedUserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  accessRole: AppRole;
  allowedMenus: AdminMenuKey[];
  isSuperAdmin: boolean;
  createdAt: Date;
  image?: string | null;
}

async function getAuthenticatedUserContext() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).id) {
    return null;
  }

  const userId = (session.user as any).id as string;
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, image: true },
  });

  if (!dbUser) {
    return null;
  }

  const access = await getUserAccessControl(dbUser.id, dbUser.role);
  return { session, dbUser, access };
}

export async function login(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { success: false, message: "All fields are required" };
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return { success: false, message: "Invalid credentials" };
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return { success: false, message: "Password is incorrect" };
    }

    const token = await signJWT({ id: user.id });
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      maxAge: 1 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    return { success: true, message: "Login successful" };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Internal server error" };
  }
}

export async function register(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!name || !email || !password) {
    return { success: false, message: "All fields are required" };
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return { success: false, message: "User already exists" };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role: "ADMIN" },
    });

    const token = await signJWT({ id: user.id });
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      maxAge: 1 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    return { success: true, message: "User registered successfully", userId: user.id };
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, message: "Internal server error" };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("token");
  return { success: true, message: "Logout successful" };
}

export async function updateProfile(userId: string, formData: FormData) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || authCtx.dbUser.id !== userId) {
    return { success: false, message: "Unauthorized profile update request" };
  }

  const name = String(formData.get("name") || "").trim();
  const submittedEmail = String(formData.get("email") || "").trim();
  const avatarFile = formData.get("avatar") as File | null;

  if (!name) {
    return { success: false, message: "Full name is required" };
  }

  // Only Super Admin can update email from Profile; Admin/Manager/Staff can only update image & name
  const canEditEmail = authCtx.access.isSuperAdmin;
  const nextEmail = canEditEmail ? submittedEmail : authCtx.dbUser.email;

  if (!nextEmail) {
    return { success: false, message: "Email address is required" };
  }

  try {
    if (canEditEmail && nextEmail !== authCtx.dbUser.email) {
      const existingUser = await prisma.user.findFirst({
        where: { email: nextEmail, NOT: { id: userId } },
      });

      if (existingUser) {
        return { success: false, message: "Email is already taken" };
      }
    }

    let imagePath: string | null = null;
    if (avatarFile && avatarFile.size > 0) {
      imagePath = await uploadFile(avatarFile);
    }

    const updateData: { name: string; email?: string; image?: string } = { name };
    if (canEditEmail) {
      updateData.email = nextEmail;
    }
    if (imagePath) {
      updateData.image = imagePath;
    }

    await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: name,
      userEmail: nextEmail,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "PROFILE_UPDATE",
      module: "Profile",
      description: `Updated profile details${imagePath ? " (including profile picture)" : ""} for "${name}"`,
    });

    revalidatePath("/admin/profile");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: "Profile updated successfully",
      image: imagePath,
      email: nextEmail,
    };
  } catch (error) {
    console.error("Update profile error:", error);
    return { success: false, message: "Internal server error" };
  }
}

export async function updatePassword(userId: string, formData: FormData) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || authCtx.dbUser.id !== userId) {
    return { success: false, message: "Unauthorized password update request" };
  }

  // Only Super Admin can change password from Profile Settings
  if (!authCtx.access.isSuperAdmin) {
    return {
      success: false,
      message: "Only Super Admin can change password from profile settings.",
    };
  }

  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { success: false, message: "All fields are required" };
  }

  if (newPassword.length < 6) {
    return { success: false, message: "New password must be at least 6 characters" };
  }

  if (newPassword !== confirmPassword) {
    return { success: false, message: "New passwords do not match" };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, message: "User not found" };
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      return { success: false, message: "Current password is incorrect" };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: authCtx.dbUser.name,
      userEmail: authCtx.dbUser.email,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "PASSWORD_CHANGE",
      module: "Profile",
      description: `Changed account password from Profile Settings`,
    });

    return { success: true, message: "Password updated successfully" };
  } catch (error) {
    console.error("Update password error:", error);
    return { success: false, message: "Internal server error" };
  }
}

export async function getAllUsers() {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    throw new Error("Unauthorized");
  }
  const [rawUsers, accessMap] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        image: true,
      },
    }),
    getAllUserAccessControlsMap(),
  ]);

  if (authCtx.access.isSuperAdmin) {
    return rawUsers;
  }

  return rawUsers.filter((u) => {
    const rec = accessMap.get(u.id);
    return !rec?.isSuperAdmin && rec?.accessRole !== "SUPER_ADMIN";
  });
}

export async function getUsersWithAccessData() {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    throw new Error("Unauthorized");
  }

  const [rawUsers, accessMap, bootstrapState] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        image: true,
      },
    }),
    getAllUserAccessControlsMap(),
    getSuperAdminBootstrapState(),
  ]);

  const users: ManagedUserRecord[] = rawUsers.map((u) => {
    const record = accessMap.get(u.id);
    if (record) {
      return {
        ...u,
        accessRole: record.accessRole,
        allowedMenus: record.allowedMenus,
        isSuperAdmin: record.isSuperAdmin,
      };
    }

    const fallbackRole = normalizeAppRole(null, u.role);
    return {
      ...u,
      accessRole: fallbackRole,
      allowedMenus: getDefaultMenusForRole(fallbackRole),
      isSuperAdmin: false,
    };
  });

  // Super Admin account is strictly hidden from all non-Super-Admin users
  const visibleUsers = authCtx.access.isSuperAdmin
    ? users
    : users.filter((u) => !u.isSuperAdmin && u.accessRole !== "SUPER_ADMIN");

  return {
    users: visibleUsers,
    bootstrapState: authCtx.access.isSuperAdmin
      ? bootstrapState
      : { ...bootstrapState, superAdminUserId: null },
    currentUser: {
      id: authCtx.dbUser.id,
      dbRole: authCtx.dbUser.role,
      accessRole: authCtx.access.accessRole,
      allowedMenus: authCtx.access.allowedMenus,
      isSuperAdmin: authCtx.access.isSuperAdmin,
    },
  };
}

/**
 * One-time Developer Super Admin creation from the live dashboard.
 * Permanently locked after the very first Super Admin is created.
 */
export async function createInitialSuperAdmin(payload: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || authCtx.dbUser.role !== "ADMIN") {
    return {
      success: false,
      message: "Only an existing Admin can perform the one-time Super Admin setup.",
    };
  }

  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const password = String(payload.password || "");
  const confirmPassword = String(payload.confirmPassword || "");

  if (!name || !email || !password || !confirmPassword) {
    return { success: false, message: "All fields are required." };
  }

  if (password.length < 6) {
    return { success: false, message: "Password must be at least 6 characters." };
  }

  if (password !== confirmPassword) {
    return { success: false, message: "Passwords do not match." };
  }

  try {
    const state = await getSuperAdminBootstrapState();
    if (!state.canBootstrap) {
      return {
        success: false,
        message: "Super Admin has already been created. Only one Super Admin is allowed.",
      };
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return {
        success: false,
        message: "This email is already registered. Please use a dedicated developer email.",
      };
    }

    // Atomically acquire the permanent one-time lock in MySQL (PRIMARY KEY id = 1)
    const lockAcquired = await acquireOneTimeSuperAdminLock();
    if (!lockAcquired) {
      return {
        success: false,
        message: "Super Admin setup is permanently locked. Cannot create another Super Admin.",
      };
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const createdUser = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: "ADMIN",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          image: true,
        },
      });

      await upsertUserAccessControl(
        createdUser.id,
        "SUPER_ADMIN",
        ALL_ADMIN_MENU_KEYS,
        true
      );
      await finalizeOneTimeSuperAdminLock(createdUser.id);

      await logActivity({
        userId: authCtx.dbUser.id,
        userName: authCtx.dbUser.name,
        userEmail: authCtx.dbUser.email,
        userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
        action: "CREATE",
        module: "User Roles",
        description: `Created permanent Super Admin account "${name}" (${email})`,
      });

      revalidatePath("/admin/roles");

      const managedUser: ManagedUserRecord = {
        ...createdUser,
        accessRole: "SUPER_ADMIN",
        allowedMenus: [...ALL_ADMIN_MENU_KEYS],
        isSuperAdmin: true,
      };

      return {
        success: true,
        message:
          "Super Admin created and permanently locked! Sign out and log in with your Super Admin account to manage users.",
        user: managedUser,
      };
    } catch (innerErr) {
      await rollbackInitializingSuperAdminLock().catch(() => {});
      throw innerErr;
    }
  } catch (error) {
    console.error("Create initial Super Admin error:", error);
    return { success: false, message: "Failed to create Super Admin account." };
  }
}

/**
 * Super Admin & Admin: Create a new Admin / Manager / Staff user with custom menu access.
 */
export async function createManagedUser(payload: {
  name: string;
  email: string;
  password: string;
  accessRole: CreatableAppRole;
  allowedMenus: AdminMenuKey[];
}) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || !canManagePortalUsers(authCtx.access)) {
    return {
      success: false,
      message: "Unauthorized! Only Super Admin or Admin can create users.",
    };
  }

  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const password = String(payload.password || "");
  const accessRole = String(payload.accessRole || "").toUpperCase();

  if (!name || !email || !password) {
    return { success: false, message: "Name, email, and password are required." };
  }

  if (password.length < 6) {
    return { success: false, message: "Password must be at least 6 characters." };
  }

  if (!ALLOWED_CREATABLE_ROLES.has(accessRole)) {
    return {
      success: false,
      message: "Invalid user type. Allowed types: Admin, Manager, Staff.",
    };
  }

  const safeRole = accessRole as CreatableAppRole;
  const safeMenus = normalizeAllowedMenus(payload.allowedMenus, safeRole);
  if (safeMenus.length === 0) {
    return {
      success: false,
      message: "Please grant access to at least one dashboard menu.",
    };
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return { success: false, message: "A user with this email already exists." };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const dbRole = safeRole === "ADMIN" ? "ADMIN" : "USER";

    const createdUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: dbRole,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        image: true,
      },
    });

    await upsertUserAccessControl(createdUser.id, safeRole, safeMenus, false);

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: authCtx.dbUser.name,
      userEmail: authCtx.dbUser.email,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "CREATE",
      module: "User Roles",
      description: `Created ${safeRole} user "${name}" (${email}) with menus: ${safeMenus.join(", ")}`,
    });

    revalidatePath("/admin/roles");

    const managedUser: ManagedUserRecord = {
      ...createdUser,
      accessRole: safeRole,
      allowedMenus: safeMenus,
      isSuperAdmin: false,
    };

    return {
      success: true,
      message: `${name} (${safeRole}) created successfully!`,
      user: managedUser,
    };
  } catch (error) {
    console.error("Create managed user error:", error);
    return { success: false, message: "Failed to create user account." };
  }
}

/**
 * Super Admin & Admin: Edit any non-Super-Admin user's info, role, menu access, and optional password.
 */
export async function updateManagedUser(
  userId: string,
  payload: {
    name: string;
    email: string;
    accessRole: CreatableAppRole;
    allowedMenus: AdminMenuKey[];
    newPassword?: string;
  }
) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || !canManagePortalUsers(authCtx.access)) {
    return {
      success: false,
      message: "Unauthorized! Only Super Admin or Admin can edit users.",
    };
  }

  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const accessRole = String(payload.accessRole || "").toUpperCase();
  const newPassword = String(payload.newPassword || "");

  if (!name || !email) {
    return { success: false, message: "Name and email are required." };
  }

  if (!ALLOWED_CREATABLE_ROLES.has(accessRole)) {
    return {
      success: false,
      message: "Invalid user type. Allowed types: Admin, Manager, Staff.",
    };
  }

  if (newPassword && newPassword.length < 6) {
    return { success: false, message: "New password must be at least 6 characters." };
  }

  const safeRole = accessRole as CreatableAppRole;
  const safeMenus = normalizeAllowedMenus(payload.allowedMenus, safeRole);
  if (safeMenus.length === 0) {
    return {
      success: false,
      message: "Please grant access to at least one dashboard menu.",
    };
  }

  try {
    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return { success: false, message: "User not found." };
    }

    const targetAccess = await getUserAccessControl(targetUser.id, targetUser.role);
    if (targetAccess.isSuperAdmin) {
      return {
        success: false,
        message: "Protected! Super Admin account can only be updated from Profile Settings.",
      };
    }

    const emailConflict = await prisma.user.findFirst({
      where: { email, NOT: { id: userId } },
    });
    if (emailConflict) {
      return { success: false, message: "Email is already used by another account." };
    }

    const dbRole = safeRole === "ADMIN" ? "ADMIN" : "USER";
    const updateData: {
      name: string;
      email: string;
      role: "ADMIN" | "USER";
      password?: string;
    } = {
      name,
      email,
      role: dbRole,
    };

    if (newPassword) {
      updateData.password = await bcrypt.hash(newPassword, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        image: true,
      },
    });

    await upsertUserAccessControl(userId, safeRole, safeMenus, false);

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: authCtx.dbUser.name,
      userEmail: authCtx.dbUser.email,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "EDIT",
      module: "User Roles",
      description: `Updated user "${name}" (${email}) — Role: ${safeRole}, Menus: ${safeMenus.join(", ")}${newPassword ? " (password updated)" : ""}`,
    });

    revalidatePath("/admin/roles");

    const managedUser: ManagedUserRecord = {
      ...updatedUser,
      accessRole: safeRole,
      allowedMenus: safeMenus,
      isSuperAdmin: false,
    };

    return {
      success: true,
      message: "User updated successfully!",
      user: managedUser,
    };
  } catch (error) {
    console.error("Update managed user error:", error);
    return { success: false, message: "Failed to update user account." };
  }
}

/**
 * Super Admin ONLY: Edit own Super Admin name, email, and optional password directly from Manage Roles.
 * Role stays permanently locked as SUPER_ADMIN with full menu access.
 */
export async function updateSuperAdminSelf(payload: {
  name: string;
  email: string;
  newPassword?: string;
}) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || !authCtx.access.isSuperAdmin) {
    return {
      success: false,
      message: "Unauthorized! Only Super Admin can update their own Super Admin account.",
    };
  }

  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const newPassword = String(payload.newPassword || "");

  if (!name || !email) {
    return { success: false, message: "Name and email are required." };
  }

  if (newPassword && newPassword.length < 6) {
    return { success: false, message: "New password must be at least 6 characters." };
  }

  try {
    const emailConflict = await prisma.user.findFirst({
      where: { email, NOT: { id: authCtx.dbUser.id } },
    });
    if (emailConflict) {
      return { success: false, message: "Email is already used by another account." };
    }

    const updateData: { name: string; email: string; password?: string } = {
      name,
      email,
    };
    if (newPassword) {
      updateData.password = await bcrypt.hash(newPassword, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: authCtx.dbUser.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        image: true,
      },
    });

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: name,
      userEmail: email,
      userRole: "SUPER_ADMIN",
      action: newPassword ? "PASSWORD_CHANGE" : "EDIT",
      module: "User Roles",
      description: `Super Admin updated own account "${name}" (${email})${newPassword ? " including password" : ""}`,
    });

    revalidatePath("/admin/roles");
    revalidatePath("/admin/profile");

    const managedUser: ManagedUserRecord = {
      ...updatedUser,
      accessRole: "SUPER_ADMIN",
      allowedMenus: [...ALL_ADMIN_MENU_KEYS],
      isSuperAdmin: true,
    };

    return {
      success: true,
      message: "Super Admin account updated successfully!",
      user: managedUser,
    };
  } catch (error) {
    console.error("Update Super Admin self error:", error);
    return { success: false, message: "Failed to update Super Admin account." };
  }
}

export async function updateUserRole(
  userId: string,
  role: CreatableAppRole | "USER"
) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || !canManagePortalUsers(authCtx.access)) {
    return { success: false, message: "Unauthorized! Only Super Admin or Admin can change user roles." };
  }

  if (authCtx.dbUser.id === userId) {
    return { success: false, message: "You cannot change your own role!" };
  }

  const normalizedRole: CreatableAppRole =
    role === "USER" ? "STAFF" : (role as CreatableAppRole);
  if (!ALLOWED_CREATABLE_ROLES.has(normalizedRole)) {
    return { success: false, message: "Invalid role specified." };
  }

  try {
    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return { success: false, message: "User not found" };
    }

    const targetAccess = await getUserAccessControl(targetUser.id, targetUser.role);
    if (targetAccess.isSuperAdmin) {
      return {
        success: false,
        message: "Protected! Super Admin role cannot be modified.",
      };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: normalizedRole === "ADMIN" ? "ADMIN" : "USER" },
    });

    await upsertUserAccessControl(
      userId,
      normalizedRole,
      targetAccess.allowedMenus,
      false
    );

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: authCtx.dbUser.name,
      userEmail: authCtx.dbUser.email,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "EDIT",
      module: "User Roles",
      description: `Changed role for "${targetUser.name}" (${targetUser.email}) to ${normalizedRole}`,
    });

    revalidatePath("/admin/roles");
    return { success: true, message: "Role updated successfully" };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Failed to update role" };
  }
}

export async function resetUserPassword(userId: string) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || !canManagePortalUsers(authCtx.access)) {
    return { success: false, message: "Unauthorized! Only Super Admin or Admin can reset passwords." };
  }

  try {
    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return { success: false, message: "User not found" };
    }

    const targetAccess = await getUserAccessControl(targetUser.id, targetUser.role);
    if (targetAccess.isSuperAdmin) {
      return {
        success: false,
        message: "Protected! Super Admin password cannot be reset from here.",
      };
    }

    const hashedPassword = await bcrypt.hash("12345678", 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: authCtx.dbUser.name,
      userEmail: authCtx.dbUser.email,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "PASSWORD_CHANGE",
      module: "User Roles",
      description: `Reset password for "${targetUser.name}" (${targetUser.email}) to default`,
    });

    return { success: true, message: "Password reset successfully to default '12345678'" };
  } catch (error) {
    console.error("Reset password error:", error);
    return { success: false, message: "Failed to reset password" };
  }
}

export async function deleteUserAccount(userId: string) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || !canManagePortalUsers(authCtx.access)) {
    return { success: false, message: "Unauthorized! Only Super Admin or Admin can delete users." };
  }

  if (authCtx.dbUser.id === userId) {
    return { success: false, message: "You cannot delete your own account!" };
  }

  try {
    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return { success: false, message: "User not found" };
    }

    const targetAccess = await getUserAccessControl(targetUser.id, targetUser.role);
    if (targetAccess.isSuperAdmin) {
      return {
        success: false,
        message: "Protected! Super Admin account cannot be deleted by anyone.",
      };
    }

    // Reassign notices and winnerLists to current Super Admin to prevent FK constraint failure
    const currentSuperAdminId = authCtx.dbUser.id;
    await prisma.notice.updateMany({
      where: { authorId: userId },
      data: { authorId: currentSuperAdminId },
    });
    await prisma.winnerList.updateMany({
      where: { authorId: userId },
      data: { authorId: currentSuperAdminId },
    });

    await deleteUserAccessControl(userId);
    await prisma.user.delete({
      where: { id: userId },
    });

    await logActivity({
      userId: authCtx.dbUser.id,
      userName: authCtx.dbUser.name,
      userEmail: authCtx.dbUser.email,
      userRole: authCtx.access.isSuperAdmin ? "SUPER_ADMIN" : authCtx.access.accessRole,
      action: "DELETE",
      module: "User Roles",
      description: `Deleted user account "${targetUser.name}" (${targetUser.email})`,
    });

    revalidatePath("/admin/roles");
    return { success: true, message: "User account deleted successfully" };
  } catch (error) {
    console.error("Delete user error:", error);
    return { success: false, message: "Failed to delete user account" };
  }
}
