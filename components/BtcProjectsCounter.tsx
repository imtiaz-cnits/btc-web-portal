"use client";

import React, { useRef, useMemo } from "react";
import { Building2, Users, FolderKanban, TrendingUp } from "lucide-react";
import { useCounter } from "@/lib/hooks/use-gsap";
import { useLanguage } from "@/lib/LanguageContext";

const BtcProjectsCounter: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { isBn, t } = useLanguage();

  const counters = useMemo(
    () => [
      { id: "btc-design-clients", target: 700, format: "plain" as const },
      { id: "btc-projects", target: 250, format: "plain" as const },
      { id: "btc-success-rate", target: 89, format: "plain" as const },
    ],
    []
  );

  const { counterRefs } = useCounter(counters, sectionRef);

  return (
    <section
      ref={sectionRef}
      className="py-14 sm:py-18 bg-gradient-to-br from-[#effcf4] via-[#f7fdfb] to-[#f4f2ff] border-y border-emerald-200/75"
    >
      <div className="custom-container mx-auto px-3">
        {/* Highlighted Section Title */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-50 border border-red-200/90 text-red-700 text-xs sm:text-sm font-bold mb-3 shadow-2xs">
            <Building2 className="w-4 h-4 text-red-600" />
            <span className={isBn ? "font-bangla" : "uppercase font-primary"}>
              {t("আমাদের অর্জনসমূহ", "OUR ACHIEVEMENTS")}
            </span>
          </div>
          <h2
            className={`text-[24px] sm:text-[32px] lg:text-[36px] font-extrabold bg-gradient-to-r from-red-700 via-rose-600 to-purple-700 bg-clip-text text-transparent leading-snug ${
              isBn ? "font-bangla" : "font-primary"
            }`}
          >
            {t(
              "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
              "Building Technology & Consultant"
            )}
          </h2>
        </div>

        {/* 3 Counter Boxes: Design Client 700+, Project 250+, Success Rate 89% */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {/* Card 1: Design Clients 700+ */}
          <div className="group relative rounded-2xl bg-white border border-emerald-200/85 p-6 sm:p-7 text-center shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-primary flex items-center justify-center mx-auto mb-4 group-hover:bg-primary group-hover:text-white transition-colors">
              <Users className="w-6 h-6" />
            </div>
            <div className="flex items-center justify-center whitespace-nowrap">
              <span
                className="text-[38px] sm:text-[46px] font-extrabold text-slate-900 font-primary leading-none"
                ref={(el) => {
                  if (el) counterRefs.current["btc-design-clients"] = el;
                }}
              >
                0
              </span>
              <span className="text-[34px] sm:text-[42px] font-extrabold text-primary font-primary leading-none">
                +
              </span>
            </div>
            <p
              className={`text-sm sm:text-base font-bold text-slate-600 mt-2.5 mb-0 ${
                isBn ? "font-bangla" : "uppercase font-secondary tracking-wider"
              }`}
            >
              {t("ডিজাইন ক্লায়েন্ট", "Design Clients")}
            </p>
          </div>

          {/* Card 2: Projects 250+ */}
          <div className="group relative rounded-2xl bg-white border border-purple-200/85 p-6 sm:p-7 text-center shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-600 to-violet-500" />
            <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center mx-auto mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <FolderKanban className="w-6 h-6" />
            </div>
            <div className="flex items-center justify-center whitespace-nowrap">
              <span
                className="text-[38px] sm:text-[46px] font-extrabold text-slate-900 font-primary leading-none"
                ref={(el) => {
                  if (el) counterRefs.current["btc-projects"] = el;
                }}
              >
                0
              </span>
              <span className="text-[34px] sm:text-[42px] font-extrabold text-purple-600 font-primary leading-none">
                +
              </span>
            </div>
            <p
              className={`text-sm sm:text-base font-bold text-slate-600 mt-2.5 mb-0 ${
                isBn ? "font-bangla" : "uppercase font-secondary tracking-wider"
              }`}
            >
              {t("সম্পন্ন প্রজেক্ট", "Projects")}
            </p>
          </div>

          {/* Card 3: Success Rate 89% */}
          <div className="group relative rounded-2xl bg-white border border-rose-200/85 p-6 sm:p-7 text-center shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-600 to-amber-500" />
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4 group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div className="flex items-center justify-center whitespace-nowrap">
              <span
                className="text-[38px] sm:text-[46px] font-extrabold text-slate-900 font-primary leading-none"
                ref={(el) => {
                  if (el) counterRefs.current["btc-success-rate"] = el;
                }}
              >
                0
              </span>
              <span className="text-[30px] sm:text-[36px] font-extrabold text-rose-600 font-primary leading-none">
                %
              </span>
            </div>
            <p
              className={`text-sm sm:text-base font-bold text-slate-600 mt-2.5 mb-0 ${
                isBn ? "font-bangla" : "uppercase font-secondary tracking-wider"
              }`}
            >
              {t("সফলতার হার", "Success Rate")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BtcProjectsCounter;
