"use client";

import React from "react";
import Link from "next/link";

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
  return (
    <div className="hero bg-transparent overflow-hidden pt-[18px] pb-[14px] relative z-10">
      <div className="custom-container mx-auto px-3">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-[20px] sm:text-[22px] font-bold text-black mb-[4px] font-bangla leading-[1.35] tracking-tight">
            বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট
          </h1>
          <h2 className="text-[19px] sm:text-[21px] font-bold text-primary mb-0 font-bangla leading-[1.35] tracking-tight">
            এস. আলম ইজিপি-টেন্ডার কন্সালটেন্ট
          </h2>
        </div>
      </div>
    </div>
  );
};

export default Hero;

