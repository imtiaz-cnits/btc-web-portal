import React from "react";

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
 * Subtle architectural building & construction crane watermark
 * for the left card of WHAT WE OFFER sections.
 */
export const BuildingConstructionWatermark: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0 opacity-[0.075]"
  >
    <svg
      viewBox="0 0 420 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[82%] max-w-[360px] h-auto text-emerald-900"
    >
      {/* Blueprint circular crest */}
      <circle cx="210" cy="210" r="185" stroke="currentColor" strokeWidth="3" strokeDasharray="8 6" />
      <circle cx="210" cy="210" r="168" stroke="currentColor" strokeWidth="1.5" />

      {/* Construction Tower Crane */}
      <path d="M106 325V95H124V325" stroke="currentColor" strokeWidth="4" />
      <path d="M106 125L124 145M124 125L106 145M106 165L124 185M124 165L106 185M106 205L124 225M124 205L106 225M106 245L124 265M124 245L106 265M106 285L124 305M124 285L106 305" stroke="currentColor" strokeWidth="2.5" />
      {/* Crane Boom Arm */}
      <path d="M62 112H330L318 96H78L62 112Z" stroke="currentColor" strokeWidth="3.5" fill="currentColor" fillOpacity="0.08" />
      <path d="M115 95L115 62L305 96M115 62L75 96" stroke="currentColor" strokeWidth="3" />
      {/* Counterweight */}
      <rect x="64" y="112" width="24" height="18" rx="2" fill="currentColor" />
      {/* Hanging Hook & Cable */}
      <path d="M292 112V165" stroke="currentColor" strokeWidth="2.5" strokeDasharray="4 3" />
      <path d="M286 165H298L292 178L286 165Z" fill="currentColor" />
      <path d="M292 178C292 184 285 186 285 180" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />

      {/* Main High-Rise Building (Center) */}
      <rect x="160" y="138" width="96" height="187" rx="3" stroke="currentColor" strokeWidth="4.5" fill="currentColor" fillOpacity="0.07" />
      <path d="M174 138V122H242V138" stroke="currentColor" strokeWidth="3.5" />
      <path d="M196 122V108H220V122" stroke="currentColor" strokeWidth="3" />
      {/* Windows Grid */}
      {[156, 182, 208, 234, 260, 286].map((y) => (
        <g key={y}>
          <rect x="174" y={y} width="16" height="14" rx="1.5" fill="currentColor" />
          <rect x="200" y={y} width="16" height="14" rx="1.5" fill="currentColor" />
          <rect x="226" y={y} width="16" height="14" rx="1.5" fill="currentColor" />
        </g>
      ))}

      {/* Right Mid-Rise Modern Building */}
      <rect x="262" y="196" width="76" height="129" rx="3" stroke="currentColor" strokeWidth="4" fill="currentColor" fillOpacity="0.06" />
      {[214, 238, 262, 286].map((y) => (
        <g key={y}>
          <rect x="276" y={y} width="18" height="12" rx="1.5" fill="currentColor" />
          <rect x="306" y={y} width="18" height="12" rx="1.5" fill="currentColor" />
        </g>
      ))}

      {/* Left Low-Rise Wing */}
      <rect x="86" y="246" width="68" height="79" rx="3" stroke="currentColor" strokeWidth="3.5" fill="currentColor" fillOpacity="0.06" />
      {[262, 286].map((y) => (
        <g key={y}>
          <rect x="98" y={y} width="18" height="12" rx="1.5" fill="currentColor" />
          <rect x="124" y={y} width="18" height="12" rx="1.5" fill="currentColor" />
        </g>
      ))}

      {/* Ground Base Line */}
      <path d="M56 325H364" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M84 337H336" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  </div>
);

/**
 * Print page e-GP copyright watermark logo for the right card of WHAT WE OFFER sections.
 */
export const EgpCardWatermark: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0 opacity-[0.095]"
  >
    <img
      src="/assets/icon/watermark.png"
      alt=""
      loading="lazy"
      decoding="async"
      className="w-[78%] max-w-[340px] h-auto object-contain"
      onError={(e) => {
        const target = e.currentTarget;
        if (target.src.includes("/assets/")) {
          target.src = "/asset/icon/watermark.png";
        }
      }}
    />
  </div>
);
