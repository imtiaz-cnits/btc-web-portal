"use client";

import React, { useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCounter } from "@/lib/hooks/use-gsap";
import { useLanguage } from "@/lib/LanguageContext";

// Assets
import AboutImage from "@/assets/img/home/about-image.png";

const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { isBn, t } = useLanguage();

  // Home Page 3 Counters: Total Tender 1,200+, Total Submission 3,50,000, Success Rate 99.99%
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
    <section
      className="about_section bg-secondary pt-20 pb-20 lg:pb-28"
      ref={sectionRef}
    >
      <div className="custom-container mx-auto px-3">
        <div className="flex flex-wrap items-center">
          {/* Image & 3 Floating Counters Column */}
          <div className="w-full lg:w-1/2">
            <div className="img_counter flex justify-center items-center lg:pb-0 pb-[60px]">
              <div className="image_container relative lg:max-w-[80%] w-full aspect-square rounded-[24px] group transition-all duration-400 hover:scale-[1.02]">
                <Image
                  src={AboutImage}
                  alt="Building"
                  sizes="(max-width: 1024px) 92vw, 42vw"
                  quality={80}
                  placeholder="blur"
                  className="responsive_image w-full h-full rounded-[24px] object-cover"
                />

                {/* Counter Box 1: Total Tender 1,200+ */}
                <div className="counter_box1 absolute top-[110px] left-[10px] md:left-[-50px] bg-secondary text-center px-[16px] py-[10px] rounded-[16px] shadow-[0px_6px_14px_0px_rgba(0,0,0,0.12)] z-10 border border-emerald-100">
                  <div className="item flex items-center justify-center whitespace-nowrap">
                    <h2
                      className="counters text-[24px] sm:text-[28px] font-primary text-text-1 font-bold m-0 leading-none"
                      ref={(el) => {
                        if (el) counterRefs.current["total-tender"] = el;
                      }}
                    >
                      0
                    </h2>
                    <span className="plus text-[24px] sm:text-[28px] font-bold text-primary">
                      +
                    </span>
                  </div>
                  <p
                    className={`text-[14px] sm:text-[15px] text-text-2 font-semibold leading-[18px] whitespace-nowrap m-0 mt-1 ${
                      isBn ? "font-bangla" : "font-primary"
                    }`}
                  >
                    {t("মোট টেন্ডার", "Total Tender")}
                  </p>
                </div>

                {/* Counter Box 2: Total Submission 3,50,000 */}
                <div className="counter_box2 absolute bottom-[155px] right-[10px] md:right-[-50px] bg-secondary text-center px-[14px] py-[10px] rounded-[16px] shadow-[0px_6px_14px_0px_rgba(0,0,0,0.12)] z-10 border border-emerald-100">
                  <div className="item flex items-center justify-center whitespace-nowrap">
                    <h2
                      className="counters text-[24px] sm:text-[28px] font-primary text-text-1 font-bold m-0 leading-none"
                      ref={(el) => {
                        if (el) counterRefs.current["total-submission"] = el;
                      }}
                    >
                      0
                    </h2>
                  </div>
                  <p
                    className={`text-[14px] sm:text-[15px] text-text-2 font-semibold leading-[18px] whitespace-nowrap m-0 mt-1 ${
                      isBn ? "font-bangla" : "font-primary"
                    }`}
                  >
                    {t("মোট সাবমিশন", "Total Submission")}
                  </p>
                </div>

                {/* Counter Box 3: Success Rate 99.99% */}
                <div className="counter_box3 absolute bottom-[10px] md:bottom-[-40px] left-1/2 transform -translate-x-1/2 bg-secondary text-center px-[18px] py-[10px] rounded-[16px] shadow-[0px_6px_14px_0px_rgba(0,0,0,0.12)] z-10 border border-emerald-100">
                  <div className="item flex items-center justify-center whitespace-nowrap">
                    <h2
                      className="counters text-[26px] sm:text-[30px] font-primary text-text-1 font-bold m-0 leading-none"
                      ref={(el) => {
                        if (el) counterRefs.current["success-rate"] = el;
                      }}
                    >
                      0.00
                    </h2>
                    <span className="plus text-[24px] sm:text-[26px] font-bold text-primary">
                      %
                    </span>
                  </div>
                  <p
                    className={`text-[14px] sm:text-[15px] text-text-2 font-semibold leading-[18px] whitespace-nowrap m-0 mt-1 ${
                      isBn ? "font-bangla" : "font-primary"
                    }`}
                  >
                    {t("সফলতার হার", "Success Rate")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Text Content Column */}
          <div className="w-full lg:w-1/2">
            <div className="theame_content lg:mt-[0px] mt-[40px]">
              <div className="flex justify-center lg:justify-start items-center gap-[10px] mb-[20px]">
                <h1
                  className={`text-base text-secondary bg-primary px-5 py-1.5 rounded-full ${
                    isBn ? "font-bangla font-bold" : "font-primary uppercase"
                  }`}
                >
                  {t("আমাদের সম্পর্কে", "ABOUT US")}
                </h1>
              </div>
              <h2
                className={`text-[28px] lg:text-[34px] text-center lg:text-left font-bold text-text-1 mb-[18px] leading-snug ${
                  isBn ? "font-bangla" : "font-primary uppercase"
                }`}
              >
                {t(
                  "প্রতিটি প্রজেক্টে নিখুঁততা, গুণগত মান এবং শ্রেষ্ঠত্ব",
                  "Precision, Quality, and Excellence in Every Project"
                )}
              </h2>
              <p
                className={`text-[16px] leading-[26px] font-medium text-text-2 mb-[30px] text-center lg:text-left ${
                  isBn ? "font-bangla" : "font-secondary"
                }`}
              >
                {t(
                  "আমরা সয়েল টেস্ট, আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল ডিজাইন, ইন্টেরিয়র ডিজাইন, ডিজিটাল ল্যান্ড সার্ভে এবং ই-জিপি টেন্ডার কনসালটেন্সিসহ নির্মাণ খাতের সকল আধুনিক ও মানসম্মত সেবা প্রদানে বিশেষজ্ঞ। আমাদের অভিজ্ঞ ও দক্ষ টিম প্রতিটি প্রজেক্টে নিখুঁত পরিকল্পনা, সৃজনশীলতা এবং সর্বোচ্চ গুণগত মান নিশ্চিত করতে প্রতিশ্রুতিবদ্ধ। নির্মাণ ও টেন্ডার প্রক্রিয়ার প্রতিটি ধাপে আমরা আধুনিক সমাধান ও নির্ভরযোগ্য সেবা দিয়ে আপনার স্বপ্নকে বাস্তবে রূপ দিই।",
                  "We specialize in delivering top-tier construction services, including soil testing, architectural design, structural design, interior design, digital land surveys, and e-GP tender consultancy. Our expert team is committed to ensuring the success of your projects with precision, creativity, and a focus on quality—transforming your vision into reality."
                )}
              </p>
              <div className="flex justify-center lg:justify-start">
                <Link
                  href="/about"
                  className="bg-primary text-secondary px-[30px] py-[10px] rounded-tl-0 rounded-tr-[12px] rounded-bl-[12px] rounded-br-[12px] font-bold font-secondary relative overflow-hidden group transition-all duration-400 inline-block"
                >
                  <span
                    className={`relative z-[2] text-white ${
                      isBn ? "font-bangla" : "uppercase"
                    }`}
                  >
                    {t("আরও জানুন", "READ MORE")}
                  </span>
                  <span className="absolute bottom-0 left-0 w-full h-0 bg-text-1 transition-all duration-400 z-[1] group-hover:h-full"></span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
