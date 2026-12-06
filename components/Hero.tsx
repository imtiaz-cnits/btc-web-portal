"use client";

import React from "react";
import { useLanguage } from "@/lib/LanguageContext";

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
        <div className="max-w-4xl mx-auto text-center">
          <h1
            className={`text-[20px] sm:text-[22px] font-bold text-[#dc2626] mb-[4px] leading-[1.35] tracking-tight ${
              isBn ? "font-bangla" : "font-primary"
            }`}
          >
            {t(
              "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
              "Building Technology & Consultant"
            )}
          </h1>
          <h2
            className={`text-[19px] sm:text-[21px] font-bold text-[#7e22ce] mb-0 leading-[1.35] tracking-tight ${
              isBn ? "font-bangla" : "font-primary"
            }`}
          >
            {t(
              "এস. আলম ইজিপি-টেন্ডার কন্সালটেন্ট",
              "S. Alom e-GP Tender Consultant"
            )}
          </h2>
        </div>
      </div>
    </div>
  );
};

export default Hero;
