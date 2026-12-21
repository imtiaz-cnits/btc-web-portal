"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Images,
  Plus,
  Upload,
  Trash2,
  Pencil,
  Tag,
  Type,
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  ImageIcon,
  Search,
  Save,
  Sparkles,
} from "lucide-react";
import type { GalleryItem, GallerySettings } from "@/lib/galleryStore";
import { resolveGalleryImageSrc } from "@/lib/galleryImageAssets";

interface GalleryManagerClientProps {
  initialSettings: GallerySettings;
  initialItems: GalleryItem[];
}

const QUICK_TAGS: Array<{ en: string; bn: string }> = [
  { en: "ARCHITECTURE", bn: "স্থাপত্য" },
  { en: "CRAFTSMANSHIP", bn: "শিল্পকর্ম" },
  { en: "CONSTRUCTION", bn: "নির্মাণ" },
  { en: "ENGINEERING", bn: "প্রকৌশল" },
  { en: "INTERIOR", bn: "ইন্টেরিয়র" },
  { en: "EXTERIOR", bn: "এক্সটেরিয়র" },
  { en: "SITE WORK", bn: "সাইট ওয়ার্ক" },
  { en: "COMPLETED", bn: "সম্পন্ন" },
];

const getTodayDhakaDmy = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(new Date())
    .replace(/\//g, "-");

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(/\.00$/, "")} MB`;
};

export default function GalleryManagerClient({
  initialSettings,
  initialItems,
}: GalleryManagerClientProps) {
  const [settings, setSettings] = useState<GallerySettings>(initialSettings);
  const [items, setItems] = useState<GalleryItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");

  // Section heading form state
  const [tagBn, setTagBn] = useState(initialSettings.tagBn);
  const [tagEn, setTagEn] = useState(initialSettings.tagEn);
  const [titleBn, setTitleBn] = useState(initialSettings.titleBn);
  const [titleEn, setTitleEn] = useState(initialSettings.titleEn);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Item add/edit form state (Bilingual Title & Tag + Date — no position field)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState("");
  const [itemTitleBn, setItemTitleBn] = useState("");
  const [itemTag, setItemTag] = useState("");
  const [itemTagBn, setItemTagBn] = useState("");
  const [galleryDate, setGalleryDate] = useState<string>(() => getTodayDhakaDmy());
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const itemFormRef = useRef<HTMLFormElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Load project-standard Flatpickr calendar (DD-MM-YYYY) for gallery date field
  useEffect(() => {
    const initPicker = () => {
      const fp = (window as any).flatpickr;
      const el = dateInputRef.current as any;
      if (!fp || !el) return;
      if (el._flatpickr) {
        el._flatpickr.destroy();
      }
      fp(el, {
        dateFormat: "d-m-Y",
        allowInput: true,
        defaultDate: galleryDate || getTodayDhakaDmy(),
        onChange: (_selectedDates: any, dateStr: string) => {
          setGalleryDate(dateStr);
        },
      });
    };

    if (!document.getElementById("flatpickr-css")) {
      const link = document.createElement("link");
      link.id = "flatpickr-css";
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css";
      document.head.appendChild(link);
    }

    if (!document.getElementById("flatpickr-js")) {
      const script = document.createElement("script");
      script.id = "flatpickr-js";
      script.src = "https://cdn.jsdelivr.net/npm/flatpickr";
      script.onload = initPicker;
      document.head.appendChild(script);
    } else {
      initPicker();
    }

    return () => {
      const el = dateInputRef.current as any;
      if (el?._flatpickr) {
        el._flatpickr.destroy();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Flatpickr instance when editing or resetting galleryDate
  useEffect(() => {
    const el = dateInputRef.current as any;
    if (el?._flatpickr) {
      el._flatpickr.setDate(galleryDate || getTodayDhakaDmy(), false, "d-m-Y");
    }
  }, [galleryDate]);

  const resetForm = () => {
    setEditingId(null);
    setItemTitle("");
    setItemTitleBn("");
    setItemTag("");
    setItemTagBn("");
    setGalleryDate(getTodayDhakaDmy());
    setImageFile(null);
    setImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg(null);

    if (!tagBn.trim() && !tagEn.trim()) {
      setSettingsMsg({
        type: "error",
        text: "অনুগ্রহ করে সেকশন ট্যাগ (বাংলা বা ইংরেজি) লিখুন।",
      });
      return;
    }
    if (!titleBn.trim() && !titleEn.trim()) {
      setSettingsMsg({
        type: "error",
        text: "অনুগ্রহ করে সেকশন টাইটেল (বাংলা বা ইংরেজি) লিখুন।",
      });
      return;
    }

    setSavingSettings(true);
    try {
      const res = await fetch("/api/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tagBn: tagBn.trim(),
          tagEn: tagEn.trim(),
          titleBn: titleBn.trim(),
          titleEn: titleEn.trim(),
        }),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSettingsMsg({
          type: "error",
          text: data?.message || "Failed to update section title & tag.",
        });
      } else {
        setSettings(data.settings);
        setTagBn(data.settings.tagBn);
        setTagEn(data.settings.tagEn);
        setTitleBn(data.settings.titleBn);
        setTitleEn(data.settings.titleEn);
        setSettingsMsg({
          type: "success",
          text: "গ্যালারি সেকশন টাইটেল ও ট্যাগ সফলভাবে আপডেট হয়েছে!",
        });
      }
    } catch (err: any) {
      setSettingsMsg({
        type: "error",
        text: err?.message || "Something went wrong.",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (JPG, PNG, WEBP, AVIF).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg("Image file must be under 10 MB.");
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

  const handleStartEdit = (item: GalleryItem) => {
    setEditingId(item.id);
    setItemTitle(item.title);
    setItemTitleBn(item.titleBn || "");
    setItemTag(item.tag);
    setItemTagBn(item.tagBn || "");
    setGalleryDate(item.galleryDate || getTodayDhakaDmy());
    setImageFile(null);
    setImagePreview(resolveGalleryImageSrc(item.image, 800, 80));
    setErrorMsg("");
    setSuccessMsg("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    itemFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!editingId && !imageFile) {
      setErrorMsg("Please upload a gallery image.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", itemTitle.trim());
      formData.append("titleBn", itemTitleBn.trim());
      formData.append("tag", itemTag.trim());
      formData.append("tagBn", itemTagBn.trim());
      formData.append("galleryDate", galleryDate.trim() || getTodayDhakaDmy());
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const url = editingId ? `/api/gallery/${editingId}` : "/api/gallery";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data?.message || "Operation failed.");
      } else {
        if (Array.isArray(data.items)) {
          setItems(data.items);
        }
        if (data.settings) {
          setSettings(data.settings);
        }
        const optInfo = data?.optimization
          ? ` (Optimized: ${formatBytes(data.optimization.originalBytes)} → ${formatBytes(data.optimization.optimizedBytes)} WebP)`
          : "";
        setSuccessMsg(
          editingId
            ? `Gallery image updated successfully!${optInfo}`
            : `New gallery image added! It will appear first on the About page.${optInfo}`,
        );
        resetForm();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    const label = item.title || "this gallery image";
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${label}"?`,
    );
    if (!confirmed) return;

    setDeletingId(item.id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/gallery/${item.id}`, {
        method: "DELETE",
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data?.message || "Failed to delete gallery image.");
      } else {
        if (Array.isArray(data.items)) {
          setItems(data.items);
        } else {
          setItems((prev) => prev.filter((p) => p.id !== item.id));
        }
        if (editingId === item.id) {
          resetForm();
        }
        setSuccessMsg("Gallery image deleted permanently.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete gallery image.");
    } finally {
      setDeletingId(null);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredItems = q
    ? items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.titleBn || "").toLowerCase().includes(q) ||
          p.tag.toLowerCase().includes(q) ||
          (p.tagBn || "").toLowerCase().includes(q) ||
          (p.galleryDate || "").toLowerCase().includes(q),
      )
    : items;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--primary-color)] text-white flex items-center justify-center shadow-lg shadow-green-600/20">
            <Images className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">
              Our Gallery (About Page)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Manage gallery section title, tag, and photos. Latest 9 display in a 3-column grid; extra photos expand via &quot;View All&quot;.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 self-start sm:self-auto">
          <span>Total Images:</span>
          <span className="bg-[var(--primary-color)] text-white px-2.5 py-0.5 rounded-full">
            {items.length}
          </span>
        </div>
      </div>

      {/* Section Title & Tag Settings Card */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-[var(--primary-color)]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Gallery Section Tag &amp; Title
            </h2>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bangla">
            লাইভ প্রিভিউ: {settings.tagBn}
          </span>
        </div>

        {settingsMsg && (
          <div
            className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
              settingsMsg.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {settingsMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-bangla">{settingsMsg.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" /> Section Tag (বাংলা)
            </label>
            <input
              type="text"
              value={tagBn}
              onChange={(e) => setTagBn(e.target.value)}
              placeholder="যেমন: আমাদের গ্যালারি"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition font-bangla"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" /> Section Tag (English)
            </label>
            <input
              type="text"
              value={tagEn}
              onChange={(e) => setTagEn(e.target.value)}
              placeholder="e.g. OUR GALLERY"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" /> Section Title (বাংলা)
            </label>
            <input
              type="text"
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              placeholder="যেমন: ছবিতে আমাদের পথচলা ও কাজের নিখুঁত শিল্পকর্ম"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition font-bangla"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" /> Section Title (English)
            </label>
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="e.g. Our Journey in Pictures, Showcasing Our Craftsmanship"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="bg-[var(--primary-color)] hover:bg-green-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-md shadow-green-600/20 disabled:opacity-60 cursor-pointer border-0 transition active:scale-95"
          >
            {savingSettings ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Title &amp; Tag</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Add / Edit Gallery Image Form */}
      <form
        ref={itemFormRef}
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 sm:p-6 space-y-5 scroll-mt-20"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            {editingId ? (
              <Pencil className="w-4 h-4 text-amber-500" />
            ) : (
              <Plus className="w-4 h-4 text-[var(--primary-color)]" />
            )}
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {editingId ? "Edit Gallery Image" : "Add New Gallery Image"}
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
              <ImageIcon className="w-3.5 h-3.5" /> Gallery Image
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative aspect-[4/3] w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-[var(--primary-color)] bg-slate-50 dark:bg-slate-900/60 overflow-hidden cursor-pointer flex flex-col items-center justify-center transition group"
            >
              {imagePreview ? (
                <>
                  <img
                    src={imagePreview}
                    alt="Gallery preview"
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
                    Click to upload gallery image
                  </p>
                  <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    Auto-optimized to WebP (Recommended ratio 4:3, max 10MB)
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

          {/* Fields: Bilingual Title & Tag, Date (No Position Field) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5" /> Title (বাংলা)
                </label>
                <input
                  type="text"
                  value={itemTitleBn}
                  onChange={(e) => setItemTitleBn(e.target.value)}
                  placeholder="যেমন: আধুনিক ভবনের স্থাপত্যশৈলী"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition font-bangla"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5" /> Title (English)
                </label>
                <input
                  type="text"
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="e.g. Modern Building Architecture"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> Tag (বাংলা)
                </label>
                <input
                  type="text"
                  value={itemTagBn}
                  onChange={(e) => setItemTagBn(e.target.value)}
                  placeholder="যেমন: স্থাপত্য"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition font-bangla"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> Tag (English)
                </label>
                <input
                  type="text"
                  value={itemTag}
                  onChange={(e) => setItemTag(e.target.value)}
                  placeholder="e.g. ARCHITECTURE"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Date
                </label>
                <div className="relative">
                  <input
                    ref={dateInputRef}
                    type="text"
                    value={galleryDate}
                    onChange={(e) => setGalleryDate(e.target.value)}
                    placeholder="DD-MM-YYYY"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 pr-10 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-[var(--primary-color)] transition cursor-pointer"
                  />
                  <Calendar className="w-4 h-4 text-[var(--primary-color)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Quick Tag Suggestions (auto-fills both Bangla & English) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Tags:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((t) => (
                  <button
                    key={t.en}
                    type="button"
                    onClick={() => {
                      setItemTag(t.en);
                      setItemTagBn(t.bn);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                      itemTag.toUpperCase() === t.en
                        ? "bg-[var(--primary-color)] text-white border-[var(--primary-color)]"
                        : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[var(--primary-color)]"
                    }`}
                  >
                    {t.en} • <span className="font-bangla">{t.bn}</span>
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
                    <span>Optimizing &amp; Saving...</span>
                  </>
                ) : editingId ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Update Gallery Image</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Add Gallery Image</span>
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

      {/* All Gallery Images Table */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            All Gallery Images ({items.length}) — Ordered Latest First
          </h2>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, tag, or date..."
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

        {items.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-400 text-sm font-semibold">
            No gallery images added yet. Use the form above to add your first gallery photo.
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-400 text-sm font-semibold">
            No gallery images match &quot;{searchQuery}&quot;.
          </div>
        ) : (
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
                      Title
                    </th>
                    <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Tag
                    </th>
                    <th className="py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                      Date
                    </th>
                    <th className="py-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 text-right w-40">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                  {filteredItems.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition"
                    >
                      <td className="py-2.5 px-3 text-center">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 text-xs font-extrabold">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
                          <img
                            src={resolveGalleryImageSrc(item.image, 320, 75)}
                            alt={item.title || "Gallery Image"}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="space-y-0.5">
                          <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white leading-snug font-bangla">
                            {item.titleBn || item.title || "Untitled Gallery Image"}
                          </div>
                          {item.titleBn && item.title && (
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-snug">
                              {item.title}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {item.tag || item.tagBn ? (
                          <div className="flex flex-col items-start gap-1">
                            {item.tagBn && (
                              <span className="inline-flex items-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[11px] px-2.5 py-0.5 rounded-full whitespace-nowrap font-bangla">
                                {item.tagBn}
                              </span>
                            )}
                            {item.tag && (
                              <span className="inline-flex items-center bg-slate-100 dark:bg-slate-700/70 text-slate-600 dark:text-slate-200 font-bold text-[10px] px-2 py-0.5 rounded-full uppercase whitespace-nowrap">
                                {item.tag}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 font-semibold">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--primary-color)] shrink-0" />
                          <span>{item.galleryDate || "—"}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold border border-amber-200 cursor-pointer transition"
                            title="Edit Gallery Image"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDelete(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold border border-red-200 cursor-pointer transition disabled:opacity-50"
                            title="Delete Gallery Image"
                          >
                            {deletingId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
