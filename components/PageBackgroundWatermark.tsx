"use client";

import React from "react";

interface PageBackgroundWatermarkProps {
  variant?: "modern" | "subtle";
}

export default function PageBackgroundWatermark({
  variant = "modern",
}: PageBackgroundWatermarkProps) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none print:hidden"
    >
      {variant === "modern" && (
        <>
          {/* Modern soft emerald/mint/sky gradient backdrop */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(155deg, #edfbf3 0%, #f8fdfb 38%, #ffffff 68%, #eff8ff 100%)",
            }}
          />

          {/* Subtle ambient radial accents (mobile responsive) */}
          <div
            className="absolute -top-24 -left-24 w-[280px] h-[280px] sm:w-[420px] sm:h-[420px] md:w-[540px] md:h-[540px] rounded-full blur-3xl opacity-55"
            style={{
              background:
                "radial-gradient(circle, rgba(90,164,105,0.28) 0%, rgba(16,185,129,0.08) 55%, transparent 75%)",
            }}
          />
          <div
            className="absolute top-[28%] -right-24 w-[260px] h-[260px] sm:w-[380px] sm:h-[380px] md:w-[500px] md:h-[500px] rounded-full blur-3xl opacity-50"
            style={{
              background:
                "radial-gradient(circle, rgba(14,165,233,0.18) 0%, rgba(90,164,105,0.10) 55%, transparent 75%)",
            }}
          />
          <div
            className="absolute -bottom-28 left-1/3 w-[280px] h-[280px] sm:w-[420px] sm:h-[420px] rounded-full blur-3xl opacity-45"
            style={{
              background:
                "radial-gradient(circle, rgba(52,211,153,0.20) 0%, rgba(90,164,105,0.06) 60%, transparent 78%)",
            }}
          />

          {/* Subtle architectural dot grid overlay */}
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(90,164,105,0.22) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
        </>
      )}

      {/* Fixed subtle centered watermark (matches print watermark) */}
      <div className="absolute inset-0 flex items-center justify-center">
        <img
          src="/assets/icon/watermark.png"
          alt=""
          className={
            variant === "modern"
              ? "w-[240px] sm:w-[340px] md:w-[440px] h-auto max-h-[75vh] object-contain opacity-[0.06]"
              : "w-[260px] sm:w-[360px] md:w-[460px] h-auto max-h-[75vh] object-contain opacity-[0.055]"
          }
          onError={(e) => {
            const target = e.currentTarget;
            if (target.src.includes("/assets/")) {
              target.src = "/asset/icon/watermark.png";
            }
          }}
        />
      </div>
    </div>
  );
}
