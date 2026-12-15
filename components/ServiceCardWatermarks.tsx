import React from "react";
import Image from "next/image";
import BtcLogoMark from "@/assets/icon/fav-logo.svg";

interface BlueprintCornerFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Architectural double-line blueprint corner-bracket frame
 * matching the reference hero title banner design.
 */
export const BlueprintCornerFrame: React.FC<BlueprintCornerFrameProps> = ({
  children,
  className = "",
}) => {
  return (
    <div className={`relative inline-block px-7 sm:px-12 py-4 sm:py-5 ${className}`}>
      {/* Top-Left Double Blueprint Corner */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-10 sm:w-14 h-10 sm:h-14">
        <span className="absolute top-2 left-0 w-full h-[1.5px] bg-primary/65" />
        <span className="absolute top-3.5 left-1.5 w-[calc(100%-6px)] h-[1px] bg-primary/45" />
        <span className="absolute top-0 left-2 h-full w-[1.5px] bg-primary/65" />
        <span className="absolute top-1.5 left-3.5 h-[calc(100%-6px)] w-[1px] bg-primary/45" />
      </span>

      {/* Top-Right Double Blueprint Corner */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-10 sm:w-14 h-10 sm:h-14">
        <span className="absolute top-2 right-0 w-full h-[1.5px] bg-primary/65" />
        <span className="absolute top-3.5 right-1.5 w-[calc(100%-6px)] h-[1px] bg-primary/45" />
        <span className="absolute top-0 right-2 h-full w-[1.5px] bg-primary/65" />
        <span className="absolute top-1.5 right-3.5 h-[calc(100%-6px)] w-[1px] bg-primary/45" />
      </span>

      {/* Bottom-Left Double Blueprint Corner */}
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-10 sm:w-14 h-10 sm:h-14">
        <span className="absolute bottom-2 left-0 w-full h-[1.5px] bg-primary/65" />
        <span className="absolute bottom-3.5 left-1.5 w-[calc(100%-6px)] h-[1px] bg-primary/45" />
        <span className="absolute bottom-0 left-2 h-full w-[1.5px] bg-primary/65" />
        <span className="absolute bottom-1.5 left-3.5 h-[calc(100%-6px)] w-[1px] bg-primary/45" />
      </span>

      {/* Bottom-Right Double Blueprint Corner */}
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-10 sm:w-14 h-10 sm:h-14">
        <span className="absolute bottom-2 right-0 w-full h-[1.5px] bg-primary/65" />
        <span className="absolute bottom-3.5 right-1.5 w-[calc(100%-6px)] h-[1px] bg-primary/45" />
        <span className="absolute bottom-0 right-2 h-full w-[1.5px] bg-primary/65" />
        <span className="absolute bottom-1.5 right-3.5 h-[calc(100%-6px)] w-[1px] bg-primary/45" />
      </span>

      <div className="relative z-10">{children}</div>
    </div>
  );
};

/**
 * Colorful architectural building & construction crane emblem SVG.
 * Reused both as the colorful background watermark in "আমাদের সেবাসমূহ"
 * and as the crisp hero title logo beside "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট".
 */
export const BuildingConstructionLogoSvg: React.FC<{ className?: string }> = ({
  className = "w-full h-auto",
}) => {
  const uid = React.useId().replace(/:/g, "");
  const crestBgId = `btcCrestBg-${uid}`;
  const mainTowerId = `btcMainTower-${uid}`;
  const rightTowerId = `btcRightTower-${uid}`;
  const leftWingId = `btcLeftWing-${uid}`;
  const craneGoldId = `btcCraneGold-${uid}`;

  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <radialGradient id={crestBgId} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
          <stop offset="65%" stopColor="#dcfce7" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#fef9c3" stopOpacity="0.45" />
        </radialGradient>
        <linearGradient id={mainTowerId} x1="160" y1="120" x2="256" y2="325" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id={rightTowerId} x1="262" y1="196" x2="338" y2="325" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={leftWingId} x1="86" y1="246" x2="154" y2="325" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <linearGradient id={craneGoldId} x1="62" y1="62" x2="330" y2="325" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Colorful Architectural Circular Crest */}
      <circle cx="210" cy="210" r="192" fill={`url(#${crestBgId})`} />
      <circle cx="210" cy="210" r="186" stroke="#16a34a" strokeWidth="5" strokeDasharray="10 6" />
      <circle cx="210" cy="210" r="170" stroke="#0d9488" strokeWidth="2.5" />

      {/* Construction Tower Crane (Vivid Amber/Gold) */}
      <path d="M106 325V95H124V325" stroke={`url(#${craneGoldId})`} strokeWidth="5" fill="#fef3c7" fillOpacity="0.65" />
      <path
        d="M106 125L124 145M124 125L106 145M106 165L124 185M124 165L106 185M106 205L124 225M124 205L106 225M106 245L124 265M124 245L106 265M106 285L124 305M124 285L106 305"
        stroke="#d97706"
        strokeWidth="3"
      />
      {/* Crane Boom Arm */}
      <path d="M62 112H332L318 95H78L62 112Z" stroke="#d97706" strokeWidth="4" fill="#fbbf24" fillOpacity="0.55" />
      <path d="M115 95L115 60L308 95M115 60L75 95" stroke="#b45309" strokeWidth="3.5" />
      {/* Counterweight */}
      <rect x="62" y="112" width="26" height="19" rx="3" fill="#b45309" />
      {/* Hanging Hook & Cable */}
      <path d="M292 112V165" stroke="#334155" strokeWidth="3" strokeDasharray="5 3" />
      <path d="M284 165H300L292 180L284 165Z" fill="#dc2626" />
      <path d="M292 180C292 188 283 190 283 182" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" />

      {/* Main High-Rise Building (Royal Blue with Golden Lit Windows) */}
      <rect x="160" y="138" width="96" height="187" rx="4" stroke="#1e3a8a" strokeWidth="4.5" fill={`url(#${mainTowerId})`} />
      <path d="M174 138V121H242V138" stroke="#1e3a8a" strokeWidth="3.5" fill="#38bdf8" />
      <path d="M196 121V106H220V121" stroke="#1e3a8a" strokeWidth="3" fill="#fbbf24" />
      {/* Windows Grid */}
      {[156, 182, 208, 234, 260, 286].map((y) => (
        <g key={y}>
          <rect x="174" y={y} width="16" height="14" rx="2" fill="#fde047" />
          <rect x="200" y={y} width="16" height="14" rx="2" fill="#e0f2fe" />
          <rect x="226" y={y} width="16" height="14" rx="2" fill="#fde047" />
        </g>
      ))}

      {/* Right Mid-Rise Modern Building (Emerald Green with Sky Glass Windows) */}
      <rect x="262" y="196" width="76" height="129" rx="4" stroke="#065f46" strokeWidth="4" fill={`url(#${rightTowerId})`} />
      {[214, 238, 262, 286].map((y) => (
        <g key={y}>
          <rect x="276" y={y} width="18" height="12" rx="2" fill="#e0f2fe" />
          <rect x="306" y={y} width="18" height="12" rx="2" fill="#fef08a" />
        </g>
      ))}

      {/* Left Low-Rise Wing (Crimson/Terracotta with Warm Cream Windows) */}
      <rect x="86" y="246" width="68" height="79" rx="4" stroke="#991b1b" strokeWidth="4" fill={`url(#${leftWingId})`} />
      {[262, 286].map((y) => (
        <g key={y}>
          <rect x="98" y={y} width="18" height="12" rx="2" fill="#fef9c3" />
          <rect x="124" y={y} width="18" height="12" rx="2" fill="#fef9c3" />
        </g>
      ))}

      {/* Ground Base Line */}
      <path d="M54 325H366" stroke="#0f766e" strokeWidth="6" strokeLinecap="round" />
      <path d="M84 338H336" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Reusable print EGP watermark logo (used beside S. Alom hero titles).
 */
export const EgpWatermarkLogo: React.FC<{ className?: string }> = ({
  className = "h-8 w-auto object-contain",
}) => (
  <img
    src="/assets/icon/watermark.png"
    alt="EGP Logo"
    decoding="async"
    className={className}
    onError={(e) => {
      const target = e.currentTarget;
      if (target.src.includes("/assets/")) {
        target.src = "/asset/icon/watermark.png";
      }
    }}
  />
);

/**
 * Colorful & clearly visible architectural building & construction crane watermark
 * for the left card of WHAT WE OFFER sections (Home & EGP Notice pages).
 */
export const BuildingConstructionWatermark: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0 opacity-[0.22]"
  >
    <BuildingConstructionLogoSvg className="w-[86%] max-w-[390px] h-auto" />
  </div>
);

/**
 * BTC logo mark watermark for the S. Alom EGP Tender Consultant card in Notice page WHAT WE OFFER.
 */
export const BtcLogoCardWatermark: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0 opacity-[0.20]"
  >
    <Image
      src={BtcLogoMark}
      alt=""
      width={300}
      height={360}
      className="w-[62%] max-w-[290px] h-auto object-contain"
    />
  </div>
);

/**
 * Print page EGP copyright watermark logo for the right card of WHAT WE OFFER sections.
 */
export const EgpCardWatermark: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0 opacity-[0.22]"
  >
    <img
      src="/assets/icon/watermark.png"
      alt=""
      loading="lazy"
      decoding="async"
      className="w-[84%] max-w-[380px] h-auto object-contain"
      onError={(e) => {
        const target = e.currentTarget;
        if (target.src.includes("/assets/")) {
          target.src = "/asset/icon/watermark.png";
        }
      }}
    />
  </div>
);
