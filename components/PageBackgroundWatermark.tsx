"use client";

import React from "react";
import {
  FileText,
  ClipboardCheck,
  ScrollText,
  BellRing,
  Megaphone,
  Landmark,
  Building2,
  CalendarClock,
  Award,
  Stamp,
  FileSpreadsheet,
  ShieldCheck,
  Compass,
  FolderKanban,
  FileCheck2,
  Scale,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

interface PageBackgroundWatermarkProps {
  variant?: "modern" | "subtle" | "quickview";
  showWatermark?: boolean;
}

interface FloatingIconSpec {
  id: string;
  Icon: LucideIcon;
  positionClass: string;
  sizeClass: string;
  iconSizeClass: string;
  paletteClass: string;
  animClass: string;
  delay: string;
  hideOnMobile?: boolean;
}

const FLOATING_NOTICE_ICONS: FloatingIconSpec[] = [
  {
    id: "file-text-tl",
    Icon: FileText,
    positionClass: "top-[10%] left-[2.5%] lg:left-[4%]",
    sizeClass: "w-11 h-11 md:w-14 md:h-14",
    iconSizeClass: "w-5 h-5 md:w-7 md:h-7",
    paletteClass: "bg-emerald-100/80 text-emerald-600 border-emerald-300/60 shadow-emerald-500/15",
    animClass: "btc-animate-float-slow",
    delay: "0s",
  },
  {
    id: "megaphone-tr",
    Icon: Megaphone,
    positionClass: "top-[12%] right-[3%] lg:right-[4.5%]",
    sizeClass: "w-11 h-11 md:w-14 md:h-14",
    iconSizeClass: "w-5 h-5 md:w-7 md:h-7",
    paletteClass: "bg-teal-100/80 text-teal-600 border-teal-300/60 shadow-teal-500/15",
    animClass: "btc-animate-float-reverse",
    delay: "0.8s",
  },
  {
    id: "bell-ring-tl2",
    Icon: BellRing,
    positionClass: "top-[24%] left-[8%] xl:left-[10%]",
    sizeClass: "w-9 h-9 md:w-11 md:h-11",
    iconSizeClass: "w-4 h-4 md:w-5 md:h-5",
    paletteClass: "bg-amber-100/80 text-amber-600 border-amber-300/60 shadow-amber-500/15",
    animClass: "btc-animate-pulse-soft",
    delay: "1.4s",
    hideOnMobile: true,
  },
  {
    id: "clipboard-tr2",
    Icon: ClipboardCheck,
    positionClass: "top-[26%] right-[8.5%] xl:right-[10.5%]",
    sizeClass: "w-10 h-10 md:w-12 md:h-12",
    iconSizeClass: "w-5 h-5 md:w-6 md:h-6",
    paletteClass: "bg-sky-100/80 text-sky-600 border-sky-300/60 shadow-sky-500/15",
    animClass: "btc-animate-drift",
    delay: "0.4s",
    hideOnMobile: true,
  },
  {
    id: "landmark-ml",
    Icon: Landmark,
    positionClass: "top-[42%] left-[1.8%] lg:left-[3%]",
    sizeClass: "w-11 h-11 md:w-14 md:h-14",
    iconSizeClass: "w-5 h-5 md:w-7 md:h-7",
    paletteClass: "bg-cyan-100/80 text-cyan-700 border-cyan-300/60 shadow-cyan-500/15",
    animClass: "btc-animate-drift",
    delay: "1.1s",
  },
  {
    id: "spreadsheet-mr",
    Icon: FileSpreadsheet,
    positionClass: "top-[45%] right-[2%] lg:right-[3.5%]",
    sizeClass: "w-11 h-11 md:w-14 md:h-14",
    iconSizeClass: "w-5 h-5 md:w-7 md:h-7",
    paletteClass: "bg-green-100/80 text-green-700 border-green-300/60 shadow-green-500/15",
    animClass: "btc-animate-float-slow",
    delay: "1.9s",
  },
  {
    id: "calendar-ml2",
    Icon: CalendarClock,
    positionClass: "top-[58%] left-[7%] xl:left-[9%]",
    sizeClass: "w-10 h-10 md:w-12 md:h-12",
    iconSizeClass: "w-4 h-4 md:w-5 md:h-5",
    paletteClass: "bg-violet-100/75 text-violet-600 border-violet-300/60 shadow-violet-500/15",
    animClass: "btc-animate-float-reverse",
    delay: "2.3s",
    hideOnMobile: true,
  },
  {
    id: "stamp-mr2",
    Icon: Stamp,
    positionClass: "top-[60%] right-[7%] xl:right-[9%]",
    sizeClass: "w-10 h-10 md:w-12 md:h-12",
    iconSizeClass: "w-4 h-4 md:w-5 md:h-5",
    paletteClass: "bg-rose-100/75 text-rose-600 border-rose-300/60 shadow-rose-500/15",
    animClass: "btc-animate-pulse-soft",
    delay: "0.6s",
    hideOnMobile: true,
  },
  {
    id: "building-bl",
    Icon: Building2,
    positionClass: "bottom-[16%] left-[2.5%] lg:left-[4%]",
    sizeClass: "w-11 h-11 md:w-14 md:h-14",
    iconSizeClass: "w-5 h-5 md:w-7 md:h-7",
    paletteClass: "bg-emerald-100/80 text-emerald-700 border-emerald-300/60 shadow-emerald-500/15",
    animClass: "btc-animate-float-reverse",
    delay: "1.6s",
  },
  {
    id: "award-br",
    Icon: Award,
    positionClass: "bottom-[15%] right-[2.5%] lg:right-[4.5%]",
    sizeClass: "w-11 h-11 md:w-14 md:h-14",
    iconSizeClass: "w-5 h-5 md:w-7 md:h-7",
    paletteClass: "bg-amber-100/80 text-amber-600 border-amber-300/60 shadow-amber-500/15",
    animClass: "btc-animate-float-slow",
    delay: "2.1s",
  },
  {
    id: "scroll-bl2",
    Icon: ScrollText,
    positionClass: "bottom-[6%] left-[16%] lg:left-[18%]",
    sizeClass: "w-10 h-10 md:w-11 md:h-11",
    iconSizeClass: "w-4 h-4 md:w-5 md:h-5",
    paletteClass: "bg-sky-100/80 text-sky-700 border-sky-300/60 shadow-sky-500/15",
    animClass: "btc-animate-drift",
    delay: "0.9s",
    hideOnMobile: true,
  },
  {
    id: "shield-br2",
    Icon: ShieldCheck,
    positionClass: "bottom-[6%] right-[16%] lg:right-[18%]",
    sizeClass: "w-10 h-10 md:w-11 md:h-11",
    iconSizeClass: "w-4 h-4 md:w-5 md:h-5",
    paletteClass: "bg-teal-100/80 text-teal-700 border-teal-300/60 shadow-teal-500/15",
    animClass: "btc-animate-float-slow",
    delay: "2.7s",
    hideOnMobile: true,
  },
];

export default function PageBackgroundWatermark({
  variant = "modern",
  showWatermark,
}: PageBackgroundWatermarkProps) {
  const isQuickView = variant === "quickview" || variant === "subtle";
  const shouldRenderWatermark = showWatermark ?? isQuickView;

  return (
    <div
      aria-hidden="true"
      data-html2canvas-ignore="true"
      className="btc-web-bg-only no-print print:hidden fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    >
      {/* Modern colorful soft gradient mesh backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background: isQuickView
            ? "linear-gradient(145deg, #ecfdf5 0%, #f0f9ff 36%, #ffffff 68%, #fefce8 100%)"
            : "linear-gradient(150deg, #e7faef 0%, #f4fdf9 32%, #f5faff 68%, #fef9ec 100%)",
        }}
      />

      {/* Ambient animated colorful orbs */}
      <div
        className="btc-animate-orb absolute -top-24 -left-24 w-[290px] h-[290px] sm:w-[440px] sm:h-[440px] md:w-[560px] md:h-[560px] rounded-full blur-3xl opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(90,164,105,0.12) 52%, transparent 75%)",
        }}
      />
      <div
        className="btc-animate-orb absolute top-[22%] -right-24 w-[280px] h-[280px] sm:w-[400px] sm:h-[400px] md:w-[520px] md:h-[520px] rounded-full blur-3xl opacity-55"
        style={{
          animationDelay: "-4s",
          background:
            "radial-gradient(circle, rgba(14,165,233,0.22) 0%, rgba(6,182,212,0.10) 55%, transparent 75%)",
        }}
      />
      <div
        className="btc-animate-orb absolute -bottom-28 left-[28%] w-[290px] h-[290px] sm:w-[440px] sm:h-[440px] md:w-[520px] md:h-[520px] rounded-full blur-3xl opacity-50"
        style={{
          animationDelay: "-8s",
          background:
            "radial-gradient(circle, rgba(245,158,11,0.16) 0%, rgba(52,211,153,0.12) 55%, transparent 78%)",
        }}
      />

      {/* Subtle architectural dot grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(16,185,129,0.24) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />

      {/* Positioned Modern Animated Notice-Related Icons */}
      <div className="absolute inset-0 overflow-hidden">
        {FLOATING_NOTICE_ICONS.map((item) => {
          const IconComp = item.Icon;
          return (
            <div
              key={item.id}
              style={{ animationDelay: item.delay }}
              className={`absolute ${item.positionClass} ${item.sizeClass} ${item.paletteClass} ${item.animClass} ${
                item.hideOnMobile ? "hidden md:flex" : "flex"
              } items-center justify-center rounded-2xl border backdrop-blur-xs shadow-lg ${
                isQuickView ? "opacity-[0.55]" : "opacity-[0.65]"
              }`}
            >
              <IconComp className={item.iconSizeClass} strokeWidth={1.75} />
            </div>
          );
        })}
      </div>

      {/* Fixed Centered BTC Watermark (Shown only when enabled, e.g. Quick View) */}
      {shouldRenderWatermark && (
        <div className="absolute inset-0 flex items-center justify-center z-[2]">
          <img
            src="/assets/icon/watermark.png"
            alt=""
            loading="lazy"
            decoding="async"
            className={
              isQuickView
                ? "w-[270px] sm:w-[370px] md:w-[460px] h-auto max-h-[75vh] object-contain opacity-[0.10]"
                : "w-[260px] sm:w-[360px] md:w-[460px] h-auto max-h-[75vh] object-contain opacity-[0.11]"
            }
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src.includes("/assets/")) {
                target.src = "/asset/icon/watermark.png";
              }
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Localized Hero & Notice Section modern decorative background accents
 * (strictly website-only; automatically excluded from Print & PDF).
 */
export function NoticeSectionAccentIcons() {
  return (
    <div
      aria-hidden="true"
      data-html2canvas-ignore="true"
      className="btc-web-bg-only no-print print:hidden pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
    >
      {/* Top-center subtle radial glow behind hero title */}
      <div
        className="absolute -top-12 left-1/2 -translate-x-1/2 w-[520px] max-w-[92vw] h-[180px] rounded-full blur-3xl opacity-55"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(16,185,129,0.22) 0%, rgba(14,165,233,0.12) 55%, transparent 75%)",
        }}
      />

      {/* Hero-flanking animated notice icons */}
      <div
        style={{ animationDelay: "0.2s" }}
        className="btc-animate-float-slow hidden sm:flex absolute top-3 left-[10%] lg:left-[16%] w-10 h-10 rounded-xl bg-white/80 border border-emerald-200/80 text-emerald-600 shadow-md shadow-emerald-500/10 items-center justify-center opacity-80"
      >
        <FileCheck2 className="w-5 h-5" strokeWidth={1.8} />
      </div>
      <div
        style={{ animationDelay: "1.1s" }}
        className="btc-animate-float-reverse hidden sm:flex absolute top-3 right-[10%] lg:right-[16%] w-10 h-10 rounded-xl bg-white/80 border border-sky-200/80 text-sky-600 shadow-md shadow-sky-500/10 items-center justify-center opacity-80"
      >
        <FolderKanban className="w-5 h-5" strokeWidth={1.8} />
      </div>
      <div
        style={{ animationDelay: "1.8s" }}
        className="btc-animate-drift hidden lg:flex absolute top-14 left-[23%] w-8 h-8 rounded-lg bg-amber-50/90 border border-amber-200/80 text-amber-600 shadow-sm items-center justify-center opacity-75"
      >
        <Compass className="w-4 h-4" strokeWidth={1.9} />
      </div>
      <div
        style={{ animationDelay: "0.7s" }}
        className="btc-animate-pulse-soft hidden lg:flex absolute top-14 right-[23%] w-8 h-8 rounded-lg bg-teal-50/90 border border-teal-200/80 text-teal-600 shadow-sm items-center justify-center opacity-75"
      >
        <Scale className="w-4 h-4" strokeWidth={1.9} />
      </div>
    </div>
  );
}
