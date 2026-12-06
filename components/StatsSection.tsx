"use client";

import React, { useRef, useMemo } from "react";
import { useCounter } from "@/lib/hooks/use-gsap";
import { useLanguage } from "@/lib/LanguageContext";

const StatsSection: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { isBn, t } = useLanguage();

  const counters = useMemo(
    () => [
      { id: "total-tender", target: 1200, format: "indian" as const },
      { id: "total-submission", target: 350000, format: "indian" as const },
      { id: "success-rate", target: 99.99, format: "decimal2" as const },
    ],
    []
  );

  const { counterRefs } = useCounter(counters, sectionRef);

  return (
    <section className="counter-wrapper py-16 sm:py-20 bg-shade-1" ref={sectionRef}>
      <div className="custom-container mx-auto px-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 max-w-5xl mx-auto">
          {/* Box 1: Total Tender 1,200+ */}
          <div className="counter-item text-center bg-white/90 rounded-2xl border border-emerald-200/80 shadow-sm px-6 py-7 hover:shadow-md transition-all duration-300">
            <div className="flex justify-center items-center whitespace-nowrap">
              <h1
                className="text-[38px] sm:text-[44px] xl:text-[50px] font-bold text-text-1 font-primary mb-0 leading-none"
                ref={(el) => {
                  if (el) counterRefs.current["total-tender"] = el;
                }}
              >
                0
              </h1>
              <h1 className="text-[38px] sm:text-[44px] xl:text-[50px] font-bold text-primary font-primary mb-0 leading-none">
                +
              </h1>
            </div>
            <p
              className={`text-base font-semibold text-text-1 mb-0 tracking-wider mt-2.5 ${
                isBn ? "font-bangla" : "font-secondary uppercase"
              }`}
            >
              {t("মোট টেন্ডার", "Total Tender")}
            </p>
          </div>

          {/* Box 2: Total Submission 3,50,000 */}
          <div className="counter-item text-center bg-white/90 rounded-2xl border border-emerald-200/80 shadow-sm px-6 py-7 hover:shadow-md transition-all duration-300">
            <div className="flex justify-center items-center whitespace-nowrap">
              <h1
                className="text-[38px] sm:text-[44px] xl:text-[50px] font-bold text-text-1 font-primary mb-0 leading-none"
                ref={(el) => {
                  if (el) counterRefs.current["total-submission"] = el;
                }}
              >
                0
              </h1>
            </div>
            <p
              className={`text-base font-semibold text-text-1 mb-0 tracking-wider mt-2.5 ${
                isBn ? "font-bangla" : "font-secondary uppercase"
              }`}
            >
              {t("মোট সাবমিশন", "Total Submission")}
            </p>
          </div>

          {/* Box 3: Success Rate 99.99% */}
          <div className="counter-item text-center bg-white/90 rounded-2xl border border-emerald-200/80 shadow-sm px-6 py-7 hover:shadow-md transition-all duration-300">
            <div className="flex justify-center items-center whitespace-nowrap">
              <h1
                className="text-[38px] sm:text-[44px] xl:text-[50px] font-bold text-text-1 font-primary mb-0 leading-none"
                ref={(el) => {
                  if (el) counterRefs.current["success-rate"] = el;
                }}
              >
                0.00
              </h1>
              <h1 className="text-[32px] sm:text-[36px] font-bold text-primary font-primary mb-0 leading-none">
                %
              </h1>
            </div>
            <p
              className={`text-base font-semibold text-text-1 mb-0 tracking-wider mt-2.5 ${
                isBn ? "font-bangla" : "font-secondary uppercase"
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

export default StatsSection;
