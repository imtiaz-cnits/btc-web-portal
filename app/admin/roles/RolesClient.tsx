"use client";

import { useState, useTransition, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  createInitialSuperAdmin,
  createManagedUser,
  updateManagedUser,
  updateSuperAdminSelf,
  resetUserPassword,
  deleteUserAccount,
} from "@/app/actions/auth";
import { recordLogoutActivity } from "@/app/actions/logs";
import {
  ADMIN_MENU_ITEMS,
  ALL_ADMIN_MENU_KEYS,
  AdminMenuKey,
  AppRole,
  CREATABLE_ROLES,
  CreatableAppRole,
  getDefaultMenusForRole,
  getRoleDisplayLabel,
} from "@/lib/rbacConfig";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  User,
  UserPlus,
  Pencil,
  Check,
  Loader2,
  Key,
  Trash2,
  Lock,
  AlertTriangle,
  X,
  Eye,
  EyeOff,
  Crown,
  LogOut,
  CheckSquare,
  Square,
} from "lucide-react";

interface UserItem {
  id: string;
  name: string | null;
  email: string;
  role: string;
  accessRole: AppRole;
  allowedMenus: AdminMenuKey[];
  isSuperAdmin: boolean;
  createdAt: Date;
  image?: string | null;
}

interface BootstrapState {
  isLocked: boolean;
  hasSuperAdmin: boolean;
  superAdminUserId: string | null;
  canBootstrap: boolean;
}

interface RolesClientProps {
  initialUsers: UserItem[];
  initialBootstrapState: BootstrapState;
  isCurrentUserSuperAdmin: boolean;
  currentUserAccessRole: AppRole;
  isLegacyAdmin: boolean;
}

const ROLE_SORT_WEIGHT: Record<AppRole, number> = {
  SUPER_ADMIN: 0,
  ADMIN: 1,
  MANAGER: 2,
  STAFF: 3,
};

function usersListSorter(list: UserItem[]) {
  return [...list].sort((a, b) => {
    const wa = a.isSuperAdmin ? 0 : (ROLE_SORT_WEIGHT[a.accessRole] ?? 4);
    const wb = b.isSuperAdmin ? 0 : (ROLE_SORT_WEIGHT[b.accessRole] ?? 4);
    if (wa !== wb) return wa - wb;
    return (a.name || a.email).localeCompare(b.name || b.email);
  });
}

function getMenuLabel(key: AdminMenuKey): string {
  return ADMIN_MENU_ITEMS.find((m) => m.key === key)?.label || key;
}

export default function RolesClient({
  initialUsers,
  initialBootstrapState,
  isCurrentUserSuperAdmin: serverIsSuperAdmin,
  currentUserAccessRole,
  isLegacyAdmin,
}: RolesClientProps) {
  const { data: session, update: updateSession } = useSession();
  const [localAvatar, setLocalAvatar] = useState<string | null>(null);
  const [users, setUsers] = useState<UserItem[]>(usersListSorter(initialUsers));
  const [bootstrapState, setBootstrapState] = useState<BootstrapState>(
    initialBootstrapState
  );
  const [justCreatedSuperAdmin, setJustCreatedSuperAdmin] = useState(false);

  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal states
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<UserItem | null>(
    null
  );

  // One-Time Super Admin Setup Modal state
  const [showSuperAdminModal, setShowSuperAdminModal] = useState(false);
  const [superForm, setSuperForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showSuperPassword, setShowSuperPassword] = useState(false);
  const [superFormError, setSuperFormError] = useState("");

  // Add / Edit User Modal state (Super Admin ONLY)
  const [userModalMode, setUserModalMode] = useState<"create" | "edit" | null>(
    null
  );
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingSuperAdminSelf, setEditingSuperAdminSelf] = useState(false);
  const [userForm, setUserForm] = useState<{
    name: string;
    email: string;
    password: string;
    accessRole: CreatableAppRole;
    allowedMenus: AdminMenuKey[];
  }>({
    name: "",
    email: "",
    password: "",
    accessRole: "STAFF",
    allowedMenus: getDefaultMenusForRole("STAFF"),
  });
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [userFormError, setUserFormError] = useState("");

  // Strictly rely on verified Super Admin & Admin access
  const isCurrentUserSuperAdmin =
    serverIsSuperAdmin || Boolean((session?.user as any)?.isSuperAdmin);
  const effectiveAccessRole =
    ((session?.user as any)?.accessRole as AppRole) || currentUserAccessRole;
  const canManageUsers =
    isCurrentUserSuperAdmin || effectiveAccessRole === "ADMIN";

  useEffect(() => {
    const handleAvatarUpdate = () => {
      const userId = (session?.user as any)?.id;
      if (userId) {
        setLocalAvatar(localStorage.getItem(`btc_avatar_${userId}`));
      }
    };
    handleAvatarUpdate();
    window.addEventListener("avatarChanged", handleAvatarUpdate);
    return () => window.removeEventListener("avatarChanged", handleAvatarUpdate);
  }, [session]);

  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search")?.toLowerCase() || "";

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Open Create User Modal (Super Admin & Admin)
  const openCreateModal = () => {
    if (!canManageUsers) return;
    setEditingUserId(null);
    setEditingSuperAdminSelf(false);
    setUserForm({
      name: "",
      email: "",
      password: "",
      accessRole: "STAFF",
      allowedMenus: getDefaultMenusForRole("STAFF"),
    });
    setShowUserPassword(false);
    setUserFormError("");
    setUserModalMode("create");
  };

  // Open Edit User Modal (Super Admin & Admin — Super Admin row editable ONLY by Super Admin themselves)
  const openEditModal = (user: UserItem) => {
    if (!canManageUsers) return;
    const isTargetSuper = user.isSuperAdmin || user.accessRole === "SUPER_ADMIN";
    const isSelf = (session?.user as any)?.id === user.id;

    if (isTargetSuper && !(isCurrentUserSuperAdmin && isSelf)) return;

    if (isTargetSuper && isSelf) {
      setEditingSuperAdminSelf(true);
      setEditingUserId(user.id);
      setUserForm({
        name: user.name || "",
        email: user.email,
        password: "",
        accessRole: "ADMIN",
        allowedMenus: [...ALL_ADMIN_MENU_KEYS],
      });
      setShowUserPassword(false);
      setUserFormError("");
      setUserModalMode("edit");
      return;
    }

    const editableRole: CreatableAppRole =
      user.accessRole === "ADMIN" ||
      user.accessRole === "MANAGER" ||
      user.accessRole === "STAFF"
        ? user.accessRole
        : "STAFF";

    setEditingSuperAdminSelf(false);
    setEditingUserId(user.id);
    setUserForm({
      name: user.name || "",
      email: user.email,
      password: "",
      accessRole: editableRole,
      allowedMenus:
        user.allowedMenus && user.allowedMenus.length > 0
          ? [...user.allowedMenus]
          : getDefaultMenusForRole(editableRole),
    });
    setShowUserPassword(false);
    setUserFormError("");
    setUserModalMode("edit");
  };

  const handleRoleOptionSelect = (role: CreatableAppRole) => {
    setUserForm((prev) => ({
      ...prev,
      accessRole: role,
      // Auto-populate sensible defaults when creating a new user
      allowedMenus:
        userModalMode === "create"
          ? getDefaultMenusForRole(role)
          : prev.allowedMenus,
    }));
  };

  const toggleMenuAccess = (menuKey: AdminMenuKey) => {
    setUserForm((prev) => {
      const exists = prev.allowedMenus.includes(menuKey);
      const nextMenus = exists
        ? prev.allowedMenus.filter((k) => k !== menuKey)
        : [...prev.allowedMenus, menuKey];
      return { ...prev, allowedMenus: nextMenus };
    });
  };

  const handleSelectAllMenus = () => {
    setUserForm((prev) => {
      const allSelected = prev.allowedMenus.length === ALL_ADMIN_MENU_KEYS.length;
      return {
        ...prev,
        allowedMenus: allSelected ? ["profile"] : [...ALL_ADMIN_MENU_KEYS],
      };
    });
  };

  const handleSuperAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuperFormError("");

    if (!superForm.name.trim() || !superForm.email.trim() || !superForm.password) {
      setSuperFormError("Please fill in all required fields.");
      return;
    }
    if (superForm.password.length < 6) {
      setSuperFormError("Password must be at least 6 characters.");
      return;
    }
    if (superForm.password !== superForm.confirmPassword) {
      setSuperFormError("Passwords do not match.");
      return;
    }

    startTransition(async () => {
      const res = await createInitialSuperAdmin({
        name: superForm.name,
        email: superForm.email,
        password: superForm.password,
        confirmPassword: superForm.confirmPassword,
      });

      if (res.success && res.user) {
        setUsers((prev) => usersListSorter([res.user as UserItem, ...prev]));
        setBootstrapState({
          isLocked: true,
          hasSuperAdmin: true,
          superAdminUserId: res.user.id,
          canBootstrap: false,
        });
        setShowSuperAdminModal(false);
        setJustCreatedSuperAdmin(true);
        setSuperForm({ name: "", email: "", password: "", confirmPassword: "" });
        showToast("success", res.message);
      } else {
        setSuperFormError(res.message || "Failed to create Super Admin.");
      }
    });
  };

  const handleUserModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) return;
    setUserFormError("");

    if (!userForm.name.trim() || !userForm.email.trim()) {
      setUserFormError("Full name and email address are required.");
      return;
    }
    if (userModalMode === "create" && userForm.password.length < 6) {
      setUserFormError("Password must be at least 6 characters.");
      return;
    }
    if (
      userModalMode === "edit" &&
      userForm.password &&
      userForm.password.length < 6
    ) {
      setUserFormError("New password must be at least 6 characters.");
      return;
    }
    if (!editingSuperAdminSelf && userForm.allowedMenus.length === 0) {
      setUserFormError("Please grant access to at least one dashboard menu.");
      return;
    }

    startTransition(async () => {
      if (userModalMode === "create") {
        const res = await createManagedUser({
          name: userForm.name,
          email: userForm.email,
          password: userForm.password,
          accessRole: userForm.accessRole,
          allowedMenus: userForm.allowedMenus,
        });

        if (res.success && res.user) {
          setUsers((prev) => usersListSorter([res.user as UserItem, ...prev]));
          setUserModalMode(null);
          showToast("success", res.message);
        } else {
          setUserFormError(res.message || "Failed to create user.");
        }
      } else if (userModalMode === "edit" && editingSuperAdminSelf && editingUserId) {
        const res = await updateSuperAdminSelf({
          name: userForm.name,
          email: userForm.email,
          newPassword: userForm.password || undefined,
        });

        if (res.success && res.user) {
          setUsers((prev) =>
            usersListSorter(
              prev.map((u) =>
                u.id === editingUserId ? (res.user as UserItem) : u
              )
            )
          );
          await updateSession({
            user: {
              ...(session?.user || {}),
              name: res.user.name,
              email: res.user.email,
            },
          });
          setUserModalMode(null);
          setEditingSuperAdminSelf(false);
          showToast("success", res.message);
        } else {
          setUserFormError(res.message || "Failed to update Super Admin account.");
        }
      } else if (userModalMode === "edit" && editingUserId) {
        const res = await updateManagedUser(editingUserId, {
          name: userForm.name,
          email: userForm.email,
          accessRole: userForm.accessRole,
          allowedMenus: userForm.allowedMenus,
          newPassword: userForm.password || undefined,
        });

        if (res.success && res.user) {
          setUsers((prev) =>
            usersListSorter(
              prev.map((u) =>
                u.id === editingUserId ? (res.user as UserItem) : u
              )
            )
          );
          setUserModalMode(null);
          showToast("success", res.message);
        } else {
          setUserFormError(res.message || "Failed to update user.");
        }
      }
    });
  };

  const handleResetPassword = async (user: UserItem) => {
    if (!canManageUsers) return;
    if (user.isSuperAdmin) {
      showToast("error", "Super Admin password is protected!");
      return;
    }

    if (
      !confirm(
        `Are you sure you want to reset the password for ${user.name || user.email} to default '12345678'?`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await resetUserPassword(user.id);
      if (res.success) {
        showToast("success", res.message);
      } else {
        showToast("error", res.message || "Failed to reset password");
      }
    });
  };

  const handleDeleteUser = async () => {
    if (!deleteConfirmUser || !canManageUsers) return;
    if (deleteConfirmUser.isSuperAdmin) {
      showToast("error", "Super Admin account cannot be deleted!");
      setDeleteConfirmUser(null);
      return;
    }
    if ((session?.user as any)?.id === deleteConfirmUser.id) {
      showToast("error", "You cannot delete your own account!");
      setDeleteConfirmUser(null);
      return;
    }
    const userId = deleteConfirmUser.id;

    startTransition(async () => {
      const res = await deleteUserAccount(userId);
      if (res.success) {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        showToast("success", res.message);
        setDeleteConfirmUser(null);
      } else {
        showToast("error", res.message || "Failed to delete account");
      }
    });
  };

  // Hide Super Admin account from all non-Super-Admin sessions
  const visibleUsers = isCurrentUserSuperAdmin
    ? users
    : users.filter((u) => !u.isSuperAdmin && u.accessRole !== "SUPER_ADMIN");

  const filteredUsers = visibleUsers.filter(
    (u) =>
      (u.name && u.name.toLowerCase().includes(searchQuery)) ||
      u.email.toLowerCase().includes(searchQuery) ||
      u.accessRole.toLowerCase().includes(searchQuery)
  );

  const renderRoleBadge = (user: UserItem) => {
    if (user.isSuperAdmin || user.accessRole === "SUPER_ADMIN") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase border shadow-sm bg-purple-50 text-purple-700 border-purple-200 whitespace-nowrap">
          <Crown className="w-3.5 h-3.5 text-purple-600" />
          SUPER ADMIN (PROTECTED)
        </span>
      );
    }
    if (user.accessRole === "ADMIN") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase border shadow-sm bg-amber-50 text-amber-700 border-amber-200 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          ADMIN
        </span>
      );
    }
    if (user.accessRole === "MANAGER") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase border shadow-sm bg-indigo-50 text-indigo-700 border-indigo-200 whitespace-nowrap">
          <Shield className="w-3.5 h-3.5 text-indigo-600" />
          MANAGER
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase border shadow-sm bg-sky-50 text-sky-700 border-sky-200 whitespace-nowrap">
        <User className="w-3.5 h-3.5 text-sky-600" />
        STAFF
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 px-5 py-3.5 rounded-xl shadow-xl text-sm font-semibold transition-all z-50 text-white flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-green-600 animate-slide-in"
              : "bg-red-600 animate-slide-in"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* One-Time Developer Super Admin Setup Banner (Visible ONLY once before Super Admin exists) */}
      {bootstrapState.canBootstrap && isLegacyAdmin && !isCurrentUserSuperAdmin && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-indigo-500/40 shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              One-Time Developer Setup
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Create Permanent Super Admin Account
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              This setup can be used <strong>only once</strong> on this server. Once the Super Admin account is created, this button is permanently disabled and only the Super Admin will be able to create, edit, or delete users.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSuperFormError("");
              setShowSuperAdminModal(true);
            }}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-5 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-amber-500/20 transition active:scale-95 shrink-0 cursor-pointer border-0"
          >
            <Crown className="w-4 h-4" />
            Create Super Admin (1-Time Only)
          </button>
        </div>
      )}

      {/* Post-Creation Quick Switch Notice */}
      {justCreatedSuperAdmin && !isCurrentUserSuperAdmin && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Check className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-emerald-900">
                Super Admin Created &amp; Permanently Locked!
              </h3>
              <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
                Sign out now and log in with your new Super Admin credentials to create Admin, Manager, or Staff accounts and assign menu permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await recordLogoutActivity().catch(() => {});
              await signOut({ callbackUrl: "/admin/auth" });
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 transition active:scale-95 shrink-0 cursor-pointer border-0"
          >
            <LogOut className="w-4 h-4" />
            Sign Out &amp; Login as Super Admin
          </button>
        </div>
      )}

      {/* Header Widget */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Shield className="w-6 h-6 text-[var(--primary-color)]" /> User Roles &amp; Privileges
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {canManageUsers
              ? "User management control panel — create Admin, Manager, or Staff accounts, assign menu access, and manage credentials."
              : "View registered portal accounts, roles, and assigned menu permissions."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {searchQuery && (
            <span className="text-xs bg-green-50 border border-green-100 text-green-700 px-3 py-1.5 rounded-lg font-bold">
              Filtered: {filteredUsers.length} of {visibleUsers.length}
            </span>
          )}
          <div className="px-3 py-2 bg-slate-100 rounded-xl text-xs font-bold text-slate-600 uppercase tracking-wide">
            Total Users: {visibleUsers.length}
          </div>

          {/* Add User Button: Visible to Super Admin & Admin */}
          {canManageUsers && (
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-[var(--primary-color)] hover:bg-green-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-green-600/20 text-xs sm:text-sm flex items-center gap-2 active:scale-95 transition cursor-pointer border-0"
            >
              <UserPlus className="w-4 h-4" />
              Add User
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-w-0 w-full">
        <div className="overflow-x-auto w-full min-h-[280px]">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="p-4 sm:p-5">Name &amp; Email</th>
                <th className="p-4 sm:p-5">Registered On</th>
                <th className="p-4 sm:p-5">Current Role</th>
                <th className="p-4 sm:p-5">Menu Access</th>
                <th className="p-4 sm:p-5">Status</th>
                {canManageUsers && (
                  <th className="p-4 sm:p-5 text-center">User Control Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => {
                  const isSuper = user.isSuperAdmin || user.accessRole === "SUPER_ADMIN";
                  const isCurrentUser = (session?.user as any)?.id === user.id;
                  const dbImage =
                    user.image && user.image !== "null" ? user.image : null;
                  const displayImage =
                    dbImage || (isCurrentUser ? localAvatar : null);

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/50 transition"
                    >
                      <td className="p-4 sm:p-5">
                        <div className="flex items-center gap-3">
                          {displayImage ? (
                            <img
                              src={displayImage}
                              alt={user.name || "User Avatar"}
                              className="w-10 h-10 rounded-full object-cover shadow-sm border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border shadow-sm shrink-0 ${
                                isSuper
                                  ? "bg-purple-50 border-purple-200 text-purple-700"
                                  : user.accessRole === "ADMIN"
                                  ? "bg-green-50 border-green-200 text-green-700"
                                  : "bg-slate-100 border-slate-200 text-slate-600"
                              }`}
                            >
                              {(user.name || user.email)
                                .substring(0, 1)
                                .toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <span className="truncate">
                                {user.name || "N/A"}
                              </span>
                              {isSuper && (
                                <span title="Protected Developer Super Admin">
                                  <Lock className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 truncate">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 sm:p-5 text-slate-500 font-medium whitespace-nowrap">
                        {(() => {
                          const d = new Date(user.createdAt);
                          return `${String(d.getDate()).padStart(2, "0")}-${String(
                            d.getMonth() + 1
                          ).padStart(2, "0")}-${d.getFullYear()}`;
                        })()}
                      </td>

                      <td className="p-4 sm:p-5">{renderRoleBadge(user)}</td>

                      <td className="p-4 sm:p-5">
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                            <Check className="w-3 h-3" />
                            All Menus (Full Access)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 max-w-[260px]">
                            {(user.allowedMenus || []).map((menuKey) => (
                              <span
                                key={menuKey}
                                className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold"
                              >
                                {getMenuLabel(menuKey)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="p-4 sm:p-5">
                        {isCurrentUser ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase border shadow-sm bg-green-50 text-green-700 border-green-200">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
                            Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase border shadow-sm bg-slate-100 text-slate-400 border-slate-200">
                            <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />
                            Offline
                          </span>
                        )}
                      </td>

                      {/* Control Actions: Visible to Super Admin & Admin (Super Admin protected; Admin cannot delete self) */}
                      {canManageUsers && (
                        <td className="p-4 sm:p-5">
                          {isSuper ? (
                            <div className="flex items-center justify-center gap-2">
                              {isCurrentUserSuperAdmin && isCurrentUser && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(user)}
                                  disabled={isPending}
                                  title="Edit Your Super Admin Account"
                                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 border-0 text-white rounded-xl transition active:scale-95 disabled:opacity-40 h-9 flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-white" />
                                  Edit
                                </button>
                              )}
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold h-9">
                                <Lock className="w-3.5 h-3.5" />
                                Protected
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2">
                              {isPending && (
                                <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                              )}

                              {/* Edit User & Menu Access Button */}
                              <button
                                type="button"
                                onClick={() => openEditModal(user)}
                                disabled={isPending}
                                title="Edit User, Role & Menu Access"
                                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 border-0 text-white rounded-xl transition active:scale-95 disabled:opacity-40 h-9 flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-white" />
                                Edit
                              </button>

                              {/* Reset Password Button */}
                              <button
                                type="button"
                                onClick={() => handleResetPassword(user)}
                                disabled={isPending}
                                title="Reset User Password to default '12345678'"
                                className="p-2 bg-amber-500 hover:bg-amber-600 border-0 text-white rounded-xl transition active:scale-95 disabled:opacity-40 h-9 w-9 flex items-center justify-center shadow-xs cursor-pointer"
                              >
                                <Key className="w-4 h-4 text-white" />
                              </button>

                              {/* Delete Account Button (Hidden on own account — Admin cannot delete self) */}
                              {!isCurrentUser && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmUser(user)}
                                  disabled={isPending}
                                  title="Delete User Account"
                                  className="p-2 bg-red-600 hover:bg-red-700 border-0 text-white rounded-xl transition active:scale-95 disabled:opacity-40 h-9 w-9 flex items-center justify-center shadow-xs cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4 text-white" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={canManageUsers ? 6 : 5}
                    className="p-12 text-center text-slate-400 font-semibold italic"
                  >
                    {searchQuery
                      ? "No matching users found for your search query."
                      : "No registered users found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── ONE-TIME SUPER ADMIN SETUP MODAL ─── */}
      {showSuperAdminModal && bootstrapState.canBootstrap && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 md:p-7 max-w-md w-full border border-slate-200 shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-purple-100 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">
                    Create Super Admin
                  </h3>
                  <p className="text-xs text-slate-500">
                    One-time permanent developer setup
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSuperAdminModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer border-0 bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-800 mb-5 leading-relaxed">
              <strong>Important:</strong> Only <strong>one</strong> Super Admin can ever be created on this server. Save these credentials securely — nobody can delete this account or create another Super Admin.
            </div>

            <form onSubmit={handleSuperAdminSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={superForm.name}
                  onChange={(e) =>
                    setSuperForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Developer Name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-purple-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={superForm.email}
                  onChange={(e) =>
                    setSuperForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="superadmin@example.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-purple-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showSuperPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={superForm.password}
                    onChange={(e) =>
                      setSuperForm((p) => ({ ...p, password: e.target.value }))
                    }
                    placeholder="Minimum 6 characters"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-800 outline-none focus:border-purple-500 focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSuperPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 cursor-pointer"
                  >
                    {showSuperPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showSuperPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={superForm.confirmPassword}
                  onChange={(e) =>
                    setSuperForm((p) => ({
                      ...p,
                      confirmPassword: e.target.value,
                    }))
                  }
                  placeholder="Re-enter password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-purple-500 focus:bg-white transition"
                />
              </div>

              {superFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {superFormError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSuperAdminModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer border-0 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer border-0 disabled:opacity-50 transition"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create &amp; Lock Super Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── ADD / EDIT USER MODAL (SUPER ADMIN & ADMIN) ─── */}
      {userModalMode && canManageUsers && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 md:p-7 max-w-xl w-full border border-slate-200 shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-green-50 border border-green-200 text-[var(--primary-color)] flex items-center justify-center shrink-0">
                  {userModalMode === "create" ? (
                    <UserPlus className="w-5 h-5" />
                  ) : (
                    <Pencil className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">
                    {userModalMode === "create"
                      ? "Add New User"
                      : editingSuperAdminSelf
                        ? "Edit Super Admin Account"
                        : "Edit User & Menu Access"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {userModalMode === "create"
                      ? "Create an Admin, Manager, or Staff account with selected menu access."
                      : editingSuperAdminSelf
                        ? "Update your Super Admin name, email address, or login password."
                        : "Update user details, role type, password, or menu permissions."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUserModalMode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer border-0 bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUserModalSubmit} className="space-y-5">
              {/* Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={userForm.name}
                    onChange={(e) =>
                      setUserForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Enter full name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[var(--primary-color)] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) =>
                      setUserForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="user@example.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[var(--primary-color)] focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  {userModalMode === "create"
                    ? "Password *"
                    : "New Password (Optional)"}
                </label>
                <div className="relative">
                  <input
                    type={showUserPassword ? "text" : "password"}
                    required={userModalMode === "create"}
                    minLength={userModalMode === "create" ? 6 : undefined}
                    value={userForm.password}
                    onChange={(e) =>
                      setUserForm((p) => ({ ...p, password: e.target.value }))
                    }
                    placeholder={
                      userModalMode === "create"
                        ? "Enter login password (min 6 chars)"
                        : "Leave blank to keep existing password"
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-800 outline-none focus:border-[var(--primary-color)] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowUserPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 cursor-pointer"
                  >
                    {showUserPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Role & Menu Access (Locked for Super Admin Self-Edit; Configurable for other users) */}
              {editingSuperAdminSelf ? (
                <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 space-y-2">
                  <div className="flex items-center gap-2 text-purple-800 text-xs font-extrabold uppercase tracking-wider">
                    <Crown className="w-4 h-4 text-purple-600" />
                    Super Admin (Protected Role)
                  </div>
                  <p className="text-xs text-purple-700 leading-relaxed">
                    Your Super Admin privileges and full access to all dashboard menus (including User Logs) remain permanently locked and protected.
                  </p>
                </div>
              ) : (
                <>
                  {/* User Type Selection: Admin / Manager / Staff */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                      User Type *
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {CREATABLE_ROLES.map((r) => {
                        const selected = userForm.accessRole === r.value;
                        return (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => handleRoleOptionSelect(r.value)}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                              selected
                                ? "bg-green-50 border-[var(--primary-color)] ring-1 ring-[var(--primary-color)]"
                                : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-xs font-extrabold uppercase ${
                                  selected
                                    ? "text-[var(--primary-color)]"
                                    : "text-slate-700"
                                }`}
                              >
                                {r.label}
                              </span>
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-[var(--primary-color)] shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                              {r.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Menu Access Permissions */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                        Menu Access Permissions *
                      </label>
                      <button
                        type="button"
                        onClick={handleSelectAllMenus}
                        className="text-[11px] font-bold text-[var(--primary-color)] hover:underline bg-transparent border-0 cursor-pointer"
                      >
                        {userForm.allowedMenus.length === ALL_ADMIN_MENU_KEYS.length
                          ? "Clear Extra Menus"
                          : "Select All Menus"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ADMIN_MENU_ITEMS.map((menu) => {
                        const checked = userForm.allowedMenus.includes(menu.key);
                        return (
                          <button
                            key={menu.key}
                            type="button"
                            onClick={() => toggleMenuAccess(menu.key)}
                            className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition cursor-pointer ${
                              checked
                                ? "bg-emerald-50/80 border-emerald-300"
                                : "bg-white border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-[var(--primary-color)] shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <div
                                className={`text-xs font-bold ${
                                  checked ? "text-emerald-900" : "text-slate-700"
                                }`}
                              >
                                {menu.label}
                              </div>
                              <div className="text-[10px] text-slate-500 leading-snug mt-0.5">
                                {menu.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {userFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {userFormError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setUserModalMode(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer border-0 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 rounded-xl bg-[var(--primary-color)] hover:bg-green-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-green-600/20 cursor-pointer border-0 disabled:opacity-50 transition"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {userModalMode === "create" ? "Create User" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modern Confirmation Modal for Safe Account Deletion (Super Admin & Admin) */}
      {deleteConfirmUser && canManageUsers && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full border border-slate-100 shadow-2xl animate-scale-in">
            <div className="w-12 h-12 bg-rose-50 border border-rose-100 rounded-2xl flex items-center justify-center text-rose-500 mb-5 shadow-sm">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-800">
              Confirm Account Deletion
            </h3>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed">
              Are you sure you want to permanently delete the{" "}
              <strong className="text-slate-800">
                {getRoleDisplayLabel(deleteConfirmUser.accessRole)}
              </strong>{" "}
              account of{" "}
              <strong className="text-slate-800 font-semibold">
                {deleteConfirmUser.name || deleteConfirmUser.email}
              </strong>
              ?
            </p>

            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-800 font-semibold mt-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-amber-700 uppercase tracking-wider text-[10px] font-bold">
                <ShieldAlert className="w-3.5 h-3.5" /> Safety Pre-requisites Active
              </div>
              <p className="leading-relaxed text-slate-600">
                To prevent orphan notices, any notice created by this user will be safely re-assigned to your account automatically before deletion.
              </p>
            </div>

            <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmUser(null)}
                className="px-5 py-2.5 bg-slate-500 hover:bg-slate-600 text-white transition font-bold rounded-xl text-xs active:scale-95 border-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={isPending}
                className="px-5 py-2.5 bg-red-600 text-white hover:bg-red-700 transition font-bold rounded-xl text-xs active:scale-95 flex items-center gap-1.5 shadow-lg shadow-red-600/10 border-0 cursor-pointer"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
