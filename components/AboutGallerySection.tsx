"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Calendar, ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  DEFAULT_GALLERY_IMAGES,
  GALLERY_PLACEHOLDER_SRC,
  resolveGalleryImageSrc,
} from "@/lib/galleryImageAssets";
import type { GalleryItem, GallerySettings } from "@/lib/galleryStore";

const FALLBACK_SETTINGS: GallerySettings = {
  tagBn: "আমাদের গ্যালারি",
  tagEn: "OUR GALLERY",
  titleBn: "ছবিতে আমাদের পথচলা ও কাজের নিখুঁত শিল্পকর্ম",
  titleEn: "Our Journey in Pictures, Showcasing Our Craftsmanship",
};

const TAG_BN_LOOKUP: Record<string, string> = {
  ARCHITECTURE: "স্থাপত্য",
  CRAFTSMANSHIP: "শিল্পকর্ম",
  CONSTRUCTION: "নির্মাণ",
  ENGINEERING: "প্রকৌশল",
  INTERIOR: "ইন্টেরিয়র",
  EXTERIOR: "এক্সটেরিয়র",
  "SITE WORK": "সাইট ওয়ার্ক",
  COMPLETED: "সম্পন্ন",
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

const toBengaliDigits = (str: string) =>
  str.replace(/\d/g, (d) => BN_DIGITS[parseInt(d, 10)]);

const toEnglishDigits = (str: string) =>
  str.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

const formatLocalizedDate = (rawDate: string, isBn: boolean) => {
  if (!rawDate) return "";
  return isBn ? toBengaliDigits(rawDate) : toEnglishDigits(rawDate);
};

const INITIAL_VISIBLE_COUNT = 9; // 3 columns x 3 rows

export default function AboutGallerySection() {
  const { isBn, t } = useLanguage();
  const [settings, setSettings] = useState<GallerySettings>(FALLBACK_SETTINGS);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;

    const loadGallery = async () => {
      try {
        const res = await fetch(`/api/gallery?_ts=${Date.now()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!active || !data?.success) return;
        if (data.settings) setSettings(data.settings);
        if (Array.isArray(data.items)) setItems(data.items);
      } catch (err) {
        console.error("Failed to fetch gallery:", err);
      } finally {
        if (active) setLoaded(true);
      }
    };

    void loadGallery();

    const handleVisibility = () => {
      if (active && document.visibilityState === "visible") {
        void loadGallery();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const hasMoreThanNine = items.length > INITIAL_VISIBLE_COUNT;
  const visibleItems =
    hasMoreThanNine && !showAll ? items.slice(0, INITIAL_VISIBLE_COUNT) : items;

  const localizedCount = isBn ? toBengaliDigits(String(items.length)) : String(items.length);

  const renderPlaceholderCard = (key: string, label?: string) => (
    <div
      key={key}
      className="group relative aspect-[4/3] w-full rounded-[22px] overflow-hidden border border-emerald-200/80 bg-emerald-50/60 shadow-sm"
    >
      <img
        src={GALLERY_PLACEHOLDER_SRC}
        alt={label || t("ছবি শীঘ্রই আসছে", "Photo Coming Soon")}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
      <div className="absolute left-0 right-0 bottom-0 p-4 sm:p-5 flex flex-col items-start gap-1.5">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/90 text-emerald-800 text-[10.5px] font-bold uppercase tracking-wider shadow-xs ${
            isBn ? "font-bangla" : "font-primary"
          }`}
        >
          {t("গ্যালারি", "GALLERY")}
        </span>
        <h3
          className={`text-white text-base sm:text-lg font-bold leading-snug m-0 drop-shadow-xs ${
            isBn ? "font-bangla" : "font-primary"
          }`}
        >
          {label || t("ছবি শীঘ্রই আসছে", "Photo Coming Soon")}
        </h3>
      </div>
    </div>
  );

  return (
    <section className="our_gallery pt-[80px] pb-[20px]">
      <div className="custom-container">
        {/* Modern Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
          <div className="space-y-4 max-w-3xl">
            <span
              className={`tag inline-flex items-center text-sm sm:text-base font-medium text-[var(--secondary-color)] bg-[var(--primary-color)] py-[6px] px-[20px] rounded-full shadow-sm ${
                isBn ? "font-bangla font-bold" : "font-primary uppercase tracking-wider"
              }`}
            >
              {t(settings.tagBn, settings.tagEn)}
            </span>
            <h2
              className={`title text-[28px] sm:text-[36px] lg:text-[40px] font-medium text-[var(--text-1)] m-0 leading-tight ${
                isBn ? "font-bangla font-bold" : "font-primary uppercase"
              }`}
            >
              {t(settings.titleBn, settings.titleEn)}
            </h2>
          </div>

          {loaded && hasMoreThanNine && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 bg-[var(--primary-color)] hover:bg-[#1f5c39] text-white font-bold px-6 py-3 rounded-xl text-sm shadow-md shadow-emerald-700/15 transition-all duration-300 cursor-pointer border-0 shrink-0 self-start md:self-auto active:scale-95"
            >
              <span className={isBn ? "font-bangla" : "font-primary uppercase tracking-wide"}>
                {showAll
                  ? t("কম দেখুন", "Show Less")
                  : t(`সব ছবি দেখুন (${localizedCount})`, `View All (${localizedCount})`)}
              </span>
              {showAll ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Modern 3-Column Card Grid (max 3 rows = 9 cards initially) */}
        {!loaded ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="aspect-[4/3] w-full rounded-[22px] bg-emerald-50/70 border border-emerald-100 animate-pulse overflow-hidden"
              >
                <img
                  src={GALLERY_PLACEHOLDER_SRC}
                  alt="Loading gallery"
                  className="w-full h-full object-cover opacity-50"
                />
              </div>
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => renderPlaceholderCard(`empty-${n}`))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((item, idx) => {
              const staticAsset = DEFAULT_GALLERY_IMAGES[item.image];
              const optimizedSrc = resolveGalleryImageSrc(item.image, 900, 80);

              const displayTitle = isBn
                ? item.titleBn || item.title
                : item.title || item.titleBn;
              const displayTag = isBn
                ? item.tagBn || TAG_BN_LOOKUP[(item.tag || "").toUpperCase()] || item.tag
                : item.tag || item.tagBn;
              const displayDate = formatLocalizedDate(item.galleryDate, isBn);

              return (
                <article
                  key={item.id}
                  className="group relative aspect-[4/3] w-full rounded-[22px] overflow-hidden bg-slate-900 border border-emerald-100/80 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.35)] hover:shadow-[0_18px_40px_-14px_rgba(22,101,52,0.38)] hover:-translate-y-1 transition-all duration-500"
                >
                  {staticAsset ? (
                    <Image
                      src={staticAsset}
                      alt={displayTitle || `Gallery ${idx + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      quality={80}
                      placeholder="blur"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                  ) : (
                    <Image
                      src={optimizedSrc}
                      alt={displayTitle || `Gallery ${idx + 1}`}
                      fill
                      unoptimized
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                  )}

                  {/* Smooth Dark Gradient Scrim for Crisp Bottom-Left Readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent opacity-90 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                  {/* Subtle Emerald Top Accent Line on Hover */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-[var(--primary-color)] to-emerald-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 pointer-events-none" />

                  {/* Bottom-Left Overlay: Dynamic Bilingual Tag, Date, Title */}
                  <div className="absolute left-0 right-0 bottom-0 p-4 sm:p-5 flex flex-col items-start text-left gap-1.5 z-10">
                    <div className="flex flex-wrap items-center gap-2">
                      {displayTag && (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--primary-color)]/95 text-white text-[10.5px] font-bold shadow-sm backdrop-blur-xs border border-white/15 ${
                            isBn ? "font-bangla" : "uppercase tracking-wider"
                          }`}
                        >
                          {displayTag}
                        </span>
                      )}
                      {displayDate && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/55 text-emerald-100 text-[10.5px] font-semibold backdrop-blur-xs border border-white/15 ${
                            isBn ? "font-bangla" : ""
                          }`}
                        >
                          <Calendar className="w-3 h-3 text-emerald-300 shrink-0" />
                          <span>{displayDate}</span>
                        </span>
                      )}
                    </div>

                    {displayTitle && (
                      <h3
                        className={`text-white font-bold text-[15px] sm:text-[17px] leading-snug line-clamp-2 m-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] group-hover:text-emerald-200 transition-colors duration-300 ${
                          isBn ? "font-bangla" : "font-primary"
                        }`}
                      >
                        {displayTitle}
                      </h3>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Centered View All Button (shown when > 9 cards) */}
        {loaded && hasMoreThanNine && (
          <div className="flex justify-center mt-10">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center gap-2 bg-[var(--primary-color)] hover:bg-[#1f5c39] text-white font-bold px-8 py-3.5 rounded-2xl text-sm shadow-lg shadow-emerald-700/20 transition-all duration-300 cursor-pointer border-0 active:scale-95"
            >
              <span className={isBn ? "font-bangla" : "font-primary uppercase tracking-wider"}>
                {showAll
                  ? t("কম দেখুন", "Show Less")
                  : t(
                      `সকল গ্যালারি ছবি দেখুন (${localizedCount})`,
                      `View All Gallery Photos (${localizedCount})`,
                    )}
              </span>
              {showAll ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
