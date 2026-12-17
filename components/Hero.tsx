"use client";

import React from "react";
import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import {
  BlueprintCornerFrame,
  EgpWatermarkLogo,
} from "@/components/ServiceCardWatermarks";
import BtcFullLogo from "@/assets/icon/Logo.svg";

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
        <div className="w-full max-w-[1360px] mx-auto flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4 lg:gap-6 text-center">
          {/* Desktop Left Company Logo (Full BTC Logo — matches title box height, dynamically responsive) */}
          <div className="hidden md:flex items-center justify-center shrink-0">
            <Image
              src={BtcFullLogo}
              alt="BTC Logo"
              width={210}
              height={70}
              priority
              className="h-[46px] lg:h-[58px] xl:h-[66px] w-auto object-contain drop-shadow-xs"
            />
          </div>

          {/* Mobile Responsive Logos Row (matches EGP Notice page mobile hero) */}
          <div className="flex md:hidden items-center justify-center gap-4">
            <Image
              src={BtcFullLogo}
              alt="BTC Logo"
              width={132}
              height={44}
              priority
              className="h-[34px] sm:h-[42px] w-auto object-contain drop-shadow-xs"
            />
            <span
              aria-hidden="true"
              className="w-[1.5px] h-7 bg-gradient-to-b from-transparent via-primary/50 to-transparent"
            />
            <EgpWatermarkLogo className="h-[34px] sm:h-[42px] w-auto object-contain drop-shadow-xs" />
          </div>

          <BlueprintCornerFrame className="w-full md:flex-1 max-w-5xl">
            <div className="flex flex-col md:flex-row items-center justify-center md:justify-evenly gap-2 md:gap-5 px-1 sm:px-3">
              {/* Left Company Name: Red Title with Crisp White Outline */}
              <h1
                className={`hero-outline-text text-[22px] sm:text-[26px] lg:text-[30px] xl:text-[31px] font-extrabold uppercase text-[#dc2626] mb-0 leading-[1.25] tracking-tight text-center md:text-left ${
                  isBn ? "font-bangla" : "font-primary"
                }`}
              >
                {t(
                  "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
                  "BUILDING TECHNOLOGY & CONSULTANT"
                )}
              </h1>

              {/* Subtle Vertical Architectural Separator on Desktop */}
              <span
                aria-hidden="true"
                className="hidden md:block w-[2px] h-9 bg-gradient-to-b from-transparent via-primary/50 to-transparent shrink-0"
              />

              {/* Right Company Name: Purple Title with Crisp White Outline */}
              <h2
                className={`hero-outline-text text-[22px] sm:text-[26px] lg:text-[30px] xl:text-[31px] font-extrabold uppercase text-[#7e22ce] mb-0 leading-[1.25] tracking-tight text-center md:text-right ${
                  isBn ? "font-bangla" : "font-primary"
                }`}
              >
                {t(
                  "এস. আলম ইজিপি টেন্ডার কন্সালটেন্ট",
                  "S. ALOM EGP TENDER CONSULTANT"
                )}
              </h2>
            </div>
          </BlueprintCornerFrame>

          {/* Desktop Right Company Logo (EGP — matches title box height, dynamically responsive) */}
          <div className="hidden md:flex items-center justify-center shrink-0">
            <EgpWatermarkLogo className="h-[56px] lg:h-[68px] xl:h-[76px] w-auto object-contain drop-shadow-xs" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
