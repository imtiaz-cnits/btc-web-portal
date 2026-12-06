"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { updateProfile, updatePassword } from "@/app/actions/auth";
import { getRoleDisplayLabel } from "@/lib/rbacConfig";
import {
  User,
  Lock,
  Save,
  KeyRound,
  Camera,
  Shield,
  Crown,
  Mail,
  CheckCircle,
  ShieldAlert,
} from "lucide-react";

export default function AdminProfilePage() {
  const { data: session, update } = useSession();
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState({ type: "", text: "" });
  const [passwordMessage, setPasswordMessage] = useState({
    type: "",
    text: "",
  });

  const [profileData, setProfileData] = useState({ name: "", email: "" });
  const [avatar, setAvatar] = useState<string | null>(null);

  const sessionUser = session?.user as any;
  const accessRole: string =
    sessionUser?.accessRole || sessionUser?.role || "STAFF";
  const isSuperAdmin =
    Boolean(sessionUser?.isSuperAdmin) || accessRole === "SUPER_ADMIN";

  useEffect(() => {
    if (session?.user) {
      setProfileData({
        name: session.user.name || "",
        email: session.user.email || "",
      });
      const userId = (session.user as any).id;
      if (session.user.image) {
        setAvatar(session.user.image);
      } else if (userId) {
        const savedAvatar = localStorage.getItem(`btc_avatar_${userId}`);
        if (savedAvatar) {
          setAvatar(savedAvatar);
        }
      }
    }
  }, [session]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setAvatar(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session?.user) return;

    setProfileLoading(true);
    setProfileMessage({ type: "", text: "" });

    const userId = (session.user as any).id;
    const formData = new FormData(e.currentTarget);

    // Non-Super-Admin users cannot modify email; ensure current email is preserved
    if (!isSuperAdmin) {
      formData.set("email", session.user.email || profileData.email);
    }

    const result = await updateProfile(userId, formData);
    if (result.success) {
      setProfileMessage({ type: "success", text: result.message });

      const newImage = result.image || session.user.image;
      if (newImage) {
        if (userId) {
          localStorage.setItem(`btc_avatar_${userId}`, newImage);
        }
        window.dispatchEvent(new Event("avatarChanged"));
      }

      const finalEmail =
        (result as any).email ||
        (isSuperAdmin
          ? (formData.get("email") as string)
          : session.user.email);

      await update({
        ...session,
        user: {
          ...session.user,
          name: formData.get("name") as string,
          email: finalEmail,
          image: newImage,
        },
      });
    } else {
      setProfileMessage({ type: "error", text: result.message });
    }
    setProfileLoading(false);
  };

  const handlePasswordSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session?.user || !isSuperAdmin) return;

    const newPassword = e.currentTarget.newPassword.value;
    const confirmPassword = e.currentTarget.confirmPassword.value;

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "New passwords do not match",
      });
      return;
    }

    setPasswordLoading(true);
    setPasswordMessage({ type: "", text: "" });

    const userId = (session.user as any).id;
    const formData = new FormData(e.currentTarget);

    const result = await updatePassword(userId, formData);
    if (result.success) {
      setPasswordMessage({ type: "success", text: result.message });
      e.currentTarget.reset();
    } else {
      setPasswordMessage({ type: "error", text: result.message });
    }
    setPasswordLoading(false);
  };

  return (
    <div className="w-full space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <User className="w-6 h-6 text-[var(--primary-color)]" />
          Profile Settings
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {isSuperAdmin
            ? "Super Admin Profile: Manage your photo, name, email, and security password."
            : "Update your profile photo and display name."}
        </p>
      </div>

      {/* ─── Profile Info Card ─── */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 md:p-8 border border-slate-700 shadow-xl relative overflow-hidden">
        {/* Decorative glow */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-green-500/10 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full translate-x-1/2 translate-y-1/2 pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-4 border-white/10 shadow-2xl bg-slate-700 flex items-center justify-center">
              {avatar ? (
                <img
                  src={avatar}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl font-extrabold text-white/60">
                  {(profileData.name || "A").substring(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            {/* Online indicator */}
            <span
              className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-2 border-slate-800 rounded-full shadow-lg"
              title="Online"
            />
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-left space-y-3">
            <div>
              <h2 className="text-2xl font-extrabold text-white leading-tight">
                {profileData.name || "No Name Set"}
              </h2>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-400 text-sm font-medium">
                  {profileData.email}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              {/* Role Badge */}
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider border shadow-sm ${
                  isSuperAdmin
                    ? "bg-purple-500/20 text-purple-200 border-purple-400/35"
                    : accessRole === "ADMIN"
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                      : accessRole === "MANAGER"
                        ? "bg-indigo-500/20 text-indigo-300 border-indigo-400/30"
                        : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                }`}
              >
                {isSuperAdmin ? (
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                ) : accessRole === "ADMIN" ? (
                  <Shield className="w-3.5 h-3.5" />
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
                {getRoleDisplayLabel(accessRole)}
              </span>

              {/* Verified / Status badge */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-green-500/20 text-green-300 border border-green-500/30">
                <CheckCircle className="w-3.5 h-3.5" />
                Active Account
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Basic Information */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b pb-4 border-slate-100">
            <User className="w-5 h-5 text-[var(--primary-color)]" />
            <h2 className="text-lg font-bold text-slate-800">
              Edit Information
            </h2>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            {/* Circular Avatar Uploader Widget */}
            <div className="flex flex-col items-center gap-3">
              <div className="relative group cursor-pointer w-24 h-24 rounded-full overflow-hidden border-4 border-slate-100 shadow-md bg-slate-50 flex items-center justify-center">
                {avatar ? (
                  <img
                    src={avatar}
                    alt="Profile Avatar"
                    className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-3xl font-extrabold text-slate-400">
                    {profileData.name.substring(0, 1).toUpperCase() || "A"}
                  </span>
                )}
                {/* Hover Edit Overlay */}
                <label className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer select-none">
                  <Camera className="w-6 h-6" />
                  <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">
                    Upload
                  </span>
                  <input
                    type="file"
                    name="avatar"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Change Photo
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Full Name
              </label>
              <input
                name="name"
                required
                value={profileData.name}
                onChange={(e) =>
                  setProfileData({ ...profileData, name: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-slate-800 focus:border-[var(--primary-color)] focus:bg-white outline-none transition text-sm"
                placeholder="Your Full Name"
              />
            </div>

            {/* Email Address: Editable ONLY for Super Admin; locked read-only for Admin/Manager/Staff */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Email Address
                </label>
                {!isSuperAdmin && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                    <Lock className="w-3 h-3" /> Read Only
                  </span>
                )}
              </div>
              <input
                type="email"
                name="email"
                required
                disabled={!isSuperAdmin}
                readOnly={!isSuperAdmin}
                value={profileData.email}
                onChange={(e) => {
                  if (isSuperAdmin) {
                    setProfileData({ ...profileData, email: e.target.value });
                  }
                }}
                className={`w-full border rounded-xl px-3 py-3 outline-none transition text-sm ${
                  isSuperAdmin
                    ? "bg-slate-50 border-slate-200 text-slate-800 focus:border-[var(--primary-color)] focus:bg-white"
                    : "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed"
                }`}
                placeholder="your@email.com"
              />
              {!isSuperAdmin && (
                <p className="text-[11px] text-slate-400 font-medium">
                  Only Super Admin can change email or login credentials.
                </p>
              )}
            </div>

            {profileMessage.text && (
              <div
                className={`p-4 rounded-xl text-sm ${
                  profileMessage.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                    : "bg-rose-50 text-rose-700 border border-rose-100"
                }`}
              >
                {profileMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={profileLoading}
              className="w-full bg-[var(--primary-color)] hover:bg-green-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-green-600/20 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 text-sm border-0 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {profileLoading ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Change Password — ONLY available to Super Admin */}
        {isSuperAdmin ? (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b pb-4 border-slate-100">
              <Lock className="w-5 h-5 text-[var(--primary-color)]" />
              <h2 className="text-lg font-bold text-slate-800">
                Security Credentials
              </h2>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Current Password
                </label>
                <input
                  type="password"
                  name="currentPassword"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-slate-800 focus:border-[var(--primary-color)] focus:bg-white outline-none transition text-sm"
                  placeholder="Enter current password"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  New Password
                </label>
                <input
                  type="password"
                  name="newPassword"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-slate-800 focus:border-[var(--primary-color)] focus:bg-white outline-none transition text-sm"
                  placeholder="Enter new password (min. 6 chars)"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-slate-800 focus:border-[var(--primary-color)] focus:bg-white outline-none transition text-sm"
                  placeholder="Confirm new password"
                />
              </div>

              {passwordMessage.text && (
                <div
                  className={`p-4 rounded-xl text-sm ${
                    passwordMessage.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                      : "bg-rose-50 text-rose-700 border border-rose-100"
                  }`}
                >
                  {passwordMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={passwordLoading}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl shadow-lg transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 text-sm border-0 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                {passwordLoading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h2 className="text-lg font-bold text-slate-800">
                Password Management Locked
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                As a{" "}
                <strong className="text-slate-700">
                  {getRoleDisplayLabel(accessRole)}
                </strong>
                , you can update your profile photo and full name from this
                page. Email and password changes are managed exclusively by the
                Super Admin.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
