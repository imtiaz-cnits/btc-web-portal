"use client";

import React from "react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  BlueprintCornerFrame,
  BuildingConstructionLogoSvg,
  EgpWatermarkLogo,
} from "@/components/ServiceCardWatermarks";

interface Notice {
  id: string;
  title: string;
  date: string;
  filePath?: string;
  fileType?: string;
  content?: string;
}

interface HeroProps {
  tenderNotices?: Notice[];
  loading?: boolean;
  error?: string | null;
}

const Hero: React.FC<HeroProps> = () => {
  const { isBn, t } = useLanguage();

  return (
    <div className="hero bg-transparent overflow-hidden pt-[18px] pb-[14px] relative z-10">
      <div className="custom-container mx-auto px-3">
        <div className="w-full max-w-6xl mx-auto text-center">
          <BlueprintCornerFrame className="w-full">
            <div className="flex flex-col md:flex-row items-center justify-between gap-2.5 md:gap-6 px-1 sm:px-3">
              {/* Left Company Name: Colorful Construction Logo + Red Title with Crisp White Outline */}
              <div className="inline-flex items-center justify-center md:justify-start gap-2 sm:gap-2.5 max-w-full">
                <BuildingConstructionLogoSvg className="w-[28px] h-[28px] sm:w-[34px] sm:h-[34px] lg:w-[40px] lg:h-[40px] shrink-0 drop-shadow-xs" />
                <h1
                  className={`hero-outline-text text-[22px] sm:text-[26px] lg:text-[31px] font-extrabold uppercase text-[#dc2626] mb-0 leading-[1.3] tracking-tight text-center md:text-left ${
                    isBn ? "font-bangla" : "font-primary"
                  }`}
                >
                  {t(
                    "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
                    "BUILDING TECHNOLOGY & CONSULTANT"
                  )}
                </h1>
              </div>

              {/* Subtle Vertical Architectural Separator on Desktop */}
              <span
                aria-hidden="true"
                className="hidden md:block w-[2px] h-9 bg-gradient-to-b from-transparent via-primary/50 to-transparent shrink-0"
              />

              {/* Right Company Name: Print e-GP Watermark Logo + Purple Title with Crisp White Outline */}
              <div className="inline-flex items-center justify-center md:justify-end gap-2 sm:gap-2.5 max-w-full">
                <EgpWatermarkLogo className="h-[26px] sm:h-[32px] lg:h-[38px] w-auto object-contain shrink-0 drop-shadow-xs" />
                <h2
                  className={`hero-outline-text text-[22px] sm:text-[26px] lg:text-[31px] font-extrabold uppercase text-[#7e22ce] mb-0 leading-[1.3] tracking-tight text-center md:text-right ${
                    isBn ? "font-bangla" : "font-primary"
                  }`}
                >
                  {t(
                    "এস. আলম ইজিপি-টেন্ডার কন্সালটেন্ট",
                    "S. ALOM E-GP TENDER CONSULTANT"
                  )}
                </h2>
              </div>
            </div>
          </BlueprintCornerFrame>
        </div>
      </div>
    </div>
  );
};

export default Hero;
