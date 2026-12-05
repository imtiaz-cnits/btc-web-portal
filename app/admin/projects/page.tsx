"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  FolderKanban,
  Plus,
  Upload,
  Trash2,
  Pencil,
  Calendar,
  Tag,
  Building2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  ImageIcon,
  Search,
} from "lucide-react";
import type { ProjectItem } from "@/lib/projectsStore";
import { resolveProjectImageSrc } from "@/lib/projectImageAssets";

const QUICK_TAGS = [
  "SHOPPING MALL",
  "EDUCATIONAL INSTITUTE",
  "HOME",
  "OFFICE",
  "HOSPITAL",
  "COMMERCIAL",
  "RESIDENTIAL",
  "INDUSTRIAL",
];

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("");
  const [duration, setDuration] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.projects)) {
        setProjects(data.projects);
      }
    } catch (err) {
      console.error("Failed to fetch projects:", err);
      setErrorMsg("Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setTag("");
    setDuration("");
    setImageFile(null);
    setImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }
    setErrorMsg("");
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStartEdit = (project: ProjectItem) => {
    setEditingId(project.id);
    setTitle(project.title);
    setTag(project.tag);
    setDuration(project.duration);
    setImageFile(null);
    setImagePreview(resolveProjectImageSrc(project.image));
    setErrorMsg("");
    setSuccessMsg("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!title.trim() || !tag.trim() || !duration.trim()) {
      setErrorMsg("Please fill in Project Title, Tag Name, and Project Duration.");
      return;
    }
    if (!editingId && !imageFile) {
      setErrorMsg("Please upload a project image.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("tag", tag.trim());
      formData.append("duration", duration.trim());
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const url = editingId ? `/api/projects/${editingId}` : "/api/projects";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.message || "Operation failed.");
      } else {
        if (Array.isArray(data.projects)) {
          setProjects(data.projects);
        } else {
          await loadProjects();
        }
        setSuccessMsg(
          editingId
            ? "Project updated successfully!"
            : "New project added! It will appear as the 1st card on the Home Page.",
        );
        resetForm();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (project: ProjectItem) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.title}"?`,
    );
    if (!confirmed) return;

    setDeletingId(project.id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || "Failed to delete project.");
      } else {
        if (Array.isArray(data.projects)) {
          setProjects(data.projects);
        } else {
          setProjects((prev) => prev.filter((p) => p.id !== project.id));
        }
        if (editingId === project.id) {
          resetForm();
        }
        setSuccessMsg("Project deleted successfully.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete project.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--primary-color)] text-white flex items-center justify-center shadow-lg shadow-green-600/20">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">
              Our Best Projects
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Manage homepage project showcase. Newly added projects appear first; top 9 display by default and the rest via &quot;Browse All Projects&quot;.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 self-start sm:self-auto">
          <span>Total Projects:</span>
          <span className="bg-[var(--primary-color)] text-white px-2.5 py-0.5 rounded-full">
            {projects.length}
          </span>
        </div>
      </div>

      {/* Add / Edit Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            {editingId ? (
              <Pencil className="w-4 h-4 text-amber-500" />
            ) : (
              <Plus className="w-4 h-4 text-[var(--primary-color)]" />
            )}
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {editingId ? "Edit Project" : "Add New Project"}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-red-600 cursor-pointer bg-transparent border-0"
            >
              <X className="w-4 h-4" /> Cancel Edit
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Image Upload & Preview */}
          <div className="lg:col-span-5 space-y-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" /> Project Image
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative aspect-[16/11] w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-[var(--primary-color)] bg-slate-50 dark:bg-slate-900/60 overflow-hidden cursor-pointer flex flex-col items-center justify-center transition group"
            >
              {imagePreview ? (
                <>
                  <img
                    src={imagePreview}
                    alt="Project preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <span className="bg-white text-slate-800 px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow">
                      <Upload className="w-3.5 h-3.5" /> Change Image
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center p-4 space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[var(--primary-color)] flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Click to upload project image
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Recommended ratio 16:11 (JPG, PNG, WEBP)
                  </p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Fields */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> Project Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. West End Business Center, Dhaka"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> Tag Name
                </label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. SHOPPING MALL"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Project Duration
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 2024-2025"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
                  required
                />
              </div>
            </div>

            {/* Quick Tag Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Tags:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                      tag.toUpperCase() === t
                        ? "bg-[var(--primary-color)] text-white border-[var(--primary-color)]"
                        : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[var(--primary-color)]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="bg-[var(--primary-color)] hover:bg-green-700 text-white font-bold px-6 py-3 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-md shadow-green-600/20 disabled:opacity-60 cursor-pointer border-0 transition active:scale-95"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : editingId ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Update Project</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Add Project</span>
                  </>
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold px-5 py-3 rounded-xl text-xs uppercase tracking-wider cursor-pointer border-0 transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Projects List View with Search Filter */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            All Projects ({projects.length}) — Ordered Latest First
          </h2>

          {/* Search Bar */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, tag, or duration..."
              className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-8 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[var(--primary-color)] shadow-xs transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 p-0 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {(() => {
          const q = searchQuery.trim().toLowerCase();
          const filteredProjects = q
            ? projects.filter(
                (p) =>
                  p.title.toLowerCase().includes(q) ||
                  p.tag.toLowerCase().includes(q) ||
                  p.duration.toLowerCase().includes(q),
              )
            : projects;

          if (loading) {
            return (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 flex items-center justify-center gap-2 text-slate-400 text-sm font-semibold">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--primary-color)]" />
                <span>Loading projects...</span>
              </div>
            );
          }

          if (projects.length === 0) {
            return (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-400 text-sm font-semibold">
                No projects added yet. Use the form above to add your first project.
              </div>
            );
          }

          if (filteredProjects.length === 0) {
            return (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-400 text-sm font-semibold">
                No projects match &quot;{searchQuery}&quot;.
              </div>
            );
          }

          return (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 w-14 text-center">
                        SL
                      </th>
                      <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 w-24">
                        Image
                      </th>
                      <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Project Title &amp; Position
                      </th>
                      <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Tag Name
                      </th>
                      <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                        Duration
                      </th>
                      <th className="py-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 text-right w-40">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                    {filteredProjects.map((project) => {
                      const originalIndex = projects.findIndex(
                        (p) => p.id === project.id,
                      );
                      return (
                        <tr
                          key={project.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition"
                        >
                          <td className="py-2.5 px-3 text-center">
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 text-xs font-extrabold">
                              {originalIndex + 1}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
                              <img
                                src={resolveProjectImageSrc(project.image)}
                                alt={project.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="space-y-1">
                              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white uppercase leading-snug">
                                {project.title}
                              </div>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  originalIndex === 0
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                                    : originalIndex < 9
                                      ? "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                                      : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                                }`}
                              >
                                {originalIndex === 0
                                  ? "Latest • 1st Card"
                                  : originalIndex < 9
                                    ? "Home Page (Top 9)"
                                    : "Browse All"}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-flex items-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[11px] px-2.5 py-1 rounded-full uppercase whitespace-nowrap">
                              {project.tag}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[var(--primary-color)] shrink-0" />
                              <span>{project.duration}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(project)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold border border-amber-200 cursor-pointer transition"
                                title="Edit Project"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === project.id}
                                onClick={() => handleDelete(project)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold border border-red-200 cursor-pointer transition disabled:opacity-50"
                                title="Delete Project"
                              >
                                {deletingId === project.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
