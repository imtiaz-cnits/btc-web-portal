"use client";

import React from "react";
import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import {
  BlueprintCornerFrame,
  EgpWatermarkLogo,
} from "@/components/ServiceCardWatermarks";
import BtcLogoMark from "@/assets/icon/fav-logo.svg";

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
        <div className="w-full max-w-[1320px] mx-auto flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4 lg:gap-6 text-center">
          {/* Desktop Left Company Logo (BTC) */}
          <div className="hidden md:flex items-center justify-center shrink-0">
            <Image
              src={BtcLogoMark}
              alt="BTC Logo"
              width={56}
              height={68}
              priority
              className="h-[46px] lg:h-[58px] w-auto object-contain drop-shadow-xs"
            />
          </div>

          <BlueprintCornerFrame className="w-full md:flex-1 max-w-5xl">
            <div className="flex flex-col md:flex-row items-center justify-center md:justify-evenly gap-2.5 md:gap-5 px-1 sm:px-3">
              {/* Left Company Name: BTC Logo (Mobile) + Red Title with Crisp White Outline */}
              <div className="inline-flex items-center justify-center gap-2 max-w-full">
                <Image
                  src={BtcLogoMark}
                  alt="BTC Logo"
                  width={32}
                  height={40}
                  priority
                  className="md:hidden h-[28px] sm:h-[34px] w-auto object-contain shrink-0 drop-shadow-xs"
                />
                <h1
                  className={`hero-outline-text text-[19px] sm:text-[25px] lg:text-[30px] xl:text-[31px] font-extrabold uppercase text-[#dc2626] mb-0 leading-[1.3] tracking-tight text-center md:text-left ${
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

              {/* Right Company Name: Purple Title with Crisp White Outline + e-GP Logo (Mobile) */}
              <div className="inline-flex items-center justify-center gap-2 max-w-full">
                <h2
                  className={`hero-outline-text text-[19px] sm:text-[25px] lg:text-[30px] xl:text-[31px] font-extrabold uppercase text-[#7e22ce] mb-0 leading-[1.3] tracking-tight text-center md:text-right ${
                    isBn ? "font-bangla" : "font-primary"
                  }`}
                >
                  {t(
                    "এস. আলম ইজিপি-টেন্ডার কন্সালটেন্ট",
                    "S. ALOM E-GP TENDER CONSULTANT"
                  )}
                </h2>
                <EgpWatermarkLogo className="md:hidden h-[24px] sm:h-[30px] w-auto object-contain shrink-0 drop-shadow-xs" />
              </div>
            </div>
          </BlueprintCornerFrame>

          {/* Desktop Right Company Logo (e-GP) */}
          <div className="hidden md:flex items-center justify-center shrink-0">
            <EgpWatermarkLogo className="h-[34px] lg:h-[44px] w-auto object-contain drop-shadow-xs" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
