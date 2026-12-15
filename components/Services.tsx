"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  Compass,
  Layers,
  Palette,
  FileCheck2,
  MapPin,
  Landmark,
  ShieldCheck,
  UserCheck,
  FileSpreadsheet,
  BadgeCheck,
  ReceiptText,
  Briefcase,
  Calculator,
  ArrowUpRight,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  BuildingConstructionWatermark,
  EgpCardWatermark,
  EgpWatermarkLogo,
} from "@/components/ServiceCardWatermarks";
import BtcLogoMark from "@/assets/icon/fav-logo.svg";

const buildingDesignServices = [
  {
    no: "01",
    titleEn: "Architectural Design",
    titleBn: "আর্কিটেকচারাল ডিজাইন (3D + 2D)",
    descEn:
      "Modern, functional architectural plans and 3D exterior designs tailored to your plot and vision.",
    descBn:
      "আপনার জমি ও চাহিদা অনুযায়ী আধুনিক, দৃষ্টিনন্দন ও কার্যকর ২ডি প্ল্যান ও ৩ডি এক্সটেরিয়র ডিজাইন।",
    icon: Compass,
  },
  {
    no: "02",
    titleEn: "Structural Design",
    titleBn: "স্ট্রাকচারাল ডিজাইন",
    descEn:
      "BNBC-compliant RCC and steel structural engineering for safe, durable, and cost-efficient builds.",
    descBn:
      "বিএনবিসি (BNBC) নীতিমালা অনুযায়ী নিরাপদ, টেকসই ও সাশ্রয়ী আরসিসি এবং স্টিল স্ট্রাকচারাল ইঞ্জিনিয়ারিং।",
    icon: Layers,
  },
  {
    no: "03",
    titleEn: "Interior Design",
    titleBn: "ইন্টেরিয়র ডিজাইন",
    descEn:
      "Aesthetic, space-optimized residential, office, and commercial interior layouts and finishing.",
    descBn:
      "বাসা, অফিস ও বাণিজ্যিক ভবনের জন্য নান্দনিক ও আধুনিক ইন্টেরিয়র লেআউট ও ফিনিশিং সলিউশন।",
    icon: Palette,
  },
  {
    no: "04",
    titleEn: "Pourashava Plan Approval",
    titleBn: "পৌরসভা প্ল্যান অনুমোদন",
    descEn:
      "Complete municipal drawing preparation, documentation, and Pourashava building plan approval.",
    descBn:
      "পৌরসভা অনুমোদনের জন্য সম্পূর্ণ ড্রয়িং প্রস্তুতি, নথিপত্র ও বিল্ডিং প্ল্যান অনুমোদন সেবা।",
    icon: FileCheck2,
  },
  {
    no: "05",
    titleEn: "Soil Test / Digital / Land Survey",
    titleBn: "সয়েল টেস্ট / ডিজিটাল ল্যান্ড সার্ভে",
    descEn:
      "Precise geotechnical soil testing, digital topographic surveying, and accurate land measurement.",
    descBn:
      "সঠিক জিওটেকনিক্যাল সয়েল টেস্ট, ডিজিটাল টপোগ্রাফিক সার্ভে ও নির্ভুল ভূমি পরিমাপ সেবা।",
    icon: MapPin,
  },
  {
    no: "06",
    titleEn: "Bank Valuation Report",
    titleBn: "ব্যাংক ভ্যালুয়েশন রিপোর্ট",
    descEn:
      "Certified property, land, and building valuation reports prepared for banks and financial institutions.",
    descBn:
      "ব্যাংক ও আর্থিক প্রতিষ্ঠানের জন্য সার্টিফাইড জমি, প্রোপার্টি ও ভবনের ভ্যালুয়েশন রিপোর্ট।",
    icon: Landmark,
  },
];

const egpTenderServices = [
  {
    no: "01",
    titleEn: "EGP Registration",
    titleBn: "ই-জিপি রেজিস্ট্রেশন",
    descEn:
      "End-to-end EGP portal registration, document verification, and contractor profile activation.",
    descBn:
      "সম্পূর্ণ ই-জিপি পোর্টাল রেজিস্ট্রেশন, ডকুমেন্ট যাচাই ও ঠিকাদার প্রোফাইল অ্যাক্টিভেশন সেবা।",
    icon: UserCheck,
  },
  {
    no: "02",
    titleEn: "e-Tender (LTM/OTM) Submission",
    titleBn: "ই-টেন্ডার (LTM/OTM) সাবমিশন",
    descEn:
      "Accurate, timely LTM & OTM tender preparation, schedule processing, and secure online submission.",
    descBn:
      "সঠিক ও সময়মতো LTM এবং OTM টেন্ডার প্রস্তুতি, সিডিউল প্রসেসিং ও নিরাপদ অনলাইন সাবমিশন।",
    icon: FileSpreadsheet,
  },
  {
    no: "03",
    titleEn: "e-Tin Registration",
    titleBn: "ই-টিন (e-TIN) রেজিস্ট্রেশন",
    descEn:
      "Fast and reliable Taxpayer Identification Number (e-TIN) registration and certificate update.",
    descBn:
      "দ্রুত ও নির্ভরযোগ্য ই-টিন সার্টিফিকেট রেজিস্ট্রেশন ও তথ্য হালনাগাদ সেবা।",
    icon: BadgeCheck,
  },
  {
    no: "04",
    titleEn: "VAT (BIN) Registration",
    titleBn: "ভ্যাট (BIN) রেজিস্ট্রেশন",
    descEn:
      "Complete Business Identification Number (BIN) registration and VAT compliance documentation.",
    descBn:
      "সম্পূর্ণ বিআইএন (BIN) রেজিস্ট্রেশন এবং ভ্যাট কমপ্লায়েন্স ডকুমেন্টেশন সহায়তা।",
    icon: ReceiptText,
  },
  {
    no: "05",
    titleEn: "Gov. Department License Profile",
    titleBn: "সরকারি দপ্তর লাইসেন্স প্রোফাইল",
    descEn:
      "Enlistment and contractor license profile setup for PWD, LGED, RHD, BWDB, BADC, EED & more.",
    descBn:
      "PWD, LGED, RHD, BWDB, BADC, EED সহ সকল সরকারি দপ্তরের নতুন লাইসেন্স ও প্রোফাইল তৈরি।",
    icon: Briefcase,
  },
  {
    no: "06",
    titleEn: "Rate Analysis",
    titleBn: "রেট অ্যানালাইসিস (BOQ)",
    descEn:
      "Detailed BOQ item costing and competitive tender rate analysis for maximum winning precision.",
    descBn:
      "টেন্ডার জয়ের সর্বোচ্চ নিশ্চয়তার জন্য নির্ভুল BOQ আইটেম কস্টিং ও রেট অ্যানালাইসিস।",
    icon: Calculator,
  },
];

const Services: React.FC = () => {
  const { isBn, t } = useLanguage();

  return (
    <section id="services" className="offer pt-[52px] pb-20">
      <div className="custom-container mx-auto px-3">
        <div className="offer_wrapper relative bg-shade-1 lg:rounded-[80px] rounded-[40px] lg:py-[52px] py-[32px] px-4 sm:px-6 lg:px-[40px] overflow-hidden border border-emerald-200/70">
          {/* Shape 1 SVG */}
          <div className="shape1 absolute left-[-20px] top-[30px] pointer-events-none opacity-80">
            <svg
              width="179"
              height="243"
              viewBox="0 0 179 243"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g clipPath="url(#clip0_194_180)">
                <path
                  d="M-26.3793 167.237C-27.7616 166.918 -28.6217 165.542 -28.3029 164.16C-26.3354 155.63 -31.672 147.093 -40.2016 145.126C-48.7313 143.158 -57.268 148.495 -59.2355 157.025C-59.5543 158.407 -60.9302 159.267 -62.3125 158.948C-63.6948 158.629 -64.555 157.253 -64.2361 155.871L-40.781 54.1864C-38.1775 42.8992 -26.8803 35.8369 -15.5931 38.4405C-4.30591 41.044 2.75641 52.3413 0.152851 63.6284L-23.3022 165.313C-23.6211 166.695 -24.997 167.556 -26.3793 167.237ZM-39.0482 140.125C-32.8795 141.548 -27.9687 145.57 -25.214 150.769L-4.8478 62.475C-2.8803 53.9453 -8.21688 45.4086 -16.7466 43.4411C-25.2762 41.4736 -33.8129 46.8102 -35.7804 55.3399L-56.1466 143.634C-51.3932 140.167 -45.2168 138.702 -39.0482 140.125Z"
                  fill="#d1ffc8"
                />
                <path
                  d="M101.779 215.721C100.397 215.402 99.5369 214.026 99.8558 212.644L126.878 95.4928L-0.423882 66.1287L-23.3022 165.313C-23.6211 166.695 -24.997 167.555 -26.3793 167.237C-27.7616 166.918 -28.6217 165.542 -28.3029 164.16C-26.3354 155.63 -31.672 147.093 -40.2016 145.126C-48.7313 143.158 -57.268 148.495 -59.2355 157.024C-61.203 165.554 -55.8664 174.091 -47.3367 176.058L88.6345 207.422C90.0169 207.741 90.877 209.117 90.5581 210.499C90.2393 211.881 88.8634 212.742 87.4811 212.423L-48.4902 181.059C-59.7738 178.456 -66.8397 167.158 -64.2361 155.871C-61.6326 144.584 -50.3318 137.522 -39.0482 140.125C-32.8795 141.548 -27.9687 145.57 -25.214 150.769L-4.8478 62.4749C-4.52894 61.0926 -3.15306 60.2325 -1.77074 60.5513L130.532 91.0689C131.914 91.3878 132.775 92.7637 132.456 94.146L104.856 213.797C104.538 215.18 103.162 216.04 101.779 215.721Z"
                  fill="#d1ffc8"
                />
                <path
                  d="M25.5327 115.386L1.09021 109.748C-0.29211 109.429 -1.15223 108.053 -0.833375 106.671L4.80464 82.2284C5.12349 80.846 6.49938 79.9859 7.8817 80.3048L32.3242 85.9428C33.7065 86.2616 34.5666 87.6375 34.2478 89.0198L28.6097 113.462C28.2909 114.845 26.9114 115.704 25.5327 115.386ZM4.74401 105.324L24.1858 109.809L28.6704 90.3667L9.22855 85.8822L4.74401 105.324Z"
                  fill="#d1ffc8"
                />
              </g>
              <defs>
                <clipPath id="clip0_194_180">
                  <rect
                    width="201.667"
                    height="201.667"
                    fill="white"
                    transform="translate(-18.2546 0.777832) rotate(12.9889)"
                  />
                </clipPath>
              </defs>
            </svg>
          </div>

          {/* Shape 2 SVG */}
          <div className="shape2 absolute right-[-20px] top-[30px] pointer-events-none opacity-80">
            <svg
              width="215"
              height="320"
              viewBox="0 0 215 320"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M174.169 75.0566C181.229 71.9611 189.487 75.185 192.583 82.2453C195.678 89.3056 192.454 97.5636 185.394 100.659C178.334 103.755 170.076 100.531 166.98 93.4704C163.885 86.4101 167.109 78.1521 174.169 75.0566ZM183.831 97.0933C188.93 94.8576 191.253 88.9078 189.017 83.8087C186.781 78.7096 180.831 76.3868 175.732 78.6224C170.633 80.858 168.31 86.8079 170.546 91.907C172.782 97.0061 178.732 99.3289 183.831 97.0933Z"
                fill="#d1ffc8"
              />
            </svg>
          </div>

          {/* Heading Wrap */}
          <div className="heading_wrap relative text-center mb-10 z-10">
            <span
              className={`tag text-[14px] sm:text-[15px] font-semibold text-secondary bg-primary px-[22px] py-[6px] rounded-[30px] z-10 tracking-wider inline-block shadow-sm ${
                isBn ? "font-bangla" : "font-primary uppercase"
              }`}
            >
              {t("আমাদের সেবাসমূহ", "WHAT WE OFFER")}
            </span>
            <h2
              className={`title text-[30px] sm:text-[38px] font-bold text-text-1 pt-[16px] max-w-[760px] mx-auto z-[1] tracking-tight ${
                isBn ? "font-bangla" : "font-primary uppercase"
              }`}
            >
              {t("আমরা যা প্রদান করি", "We Provide")}
            </h2>
            <p
              className={`text-[15px] sm:text-[16px] text-text-2 mt-2 max-w-[660px] mx-auto ${
                isBn ? "font-bangla" : "font-secondary"
              }`}
            >
              {t(
                "একই ছাদের নিচে সম্পূর্ণ বিল্ডিং ডিজাইন সমাধান এবং পেশাদার ই-জিপি টেন্ডার কনসালটেন্সি",
                "Complete Building Design Solutions & Professional EGP Tender Consultancy Under One Roof"
              )}
            </p>
          </div>

          {/* Two-Column Service Architecture */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
            {/* LEFT COLUMN: Building Technology & Consultant */}
            <div className="bg-white/95 backdrop-blur-xs rounded-[28px] border border-emerald-200/90 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
              <div className="bg-gradient-to-r from-[#1f5c3a] via-primary to-[#438e53] px-5 sm:px-6 py-5 text-white">
                <div className="flex items-center gap-3.5 sm:gap-4">
                  <div className="w-13 h-13 sm:w-15 sm:h-15 rounded-2xl bg-white/95 border border-white/60 shadow-sm flex items-center justify-center p-1.5 shrink-0">
                    <Image
                      src={BtcLogoMark}
                      alt="BTC Logo"
                      width={48}
                      height={56}
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>
                        {t("বিল্ডিং ডিজাইন সেবা", "Building Design Services")}
                      </span>
                    </div>
                    <h3
                      className={`text-[20px] sm:text-[23px] font-bold leading-snug text-white ${
                        isBn ? "font-bangla" : "font-primary"
                      }`}
                    >
                      {t(
                        "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
                        "Building Technology & Consultant"
                      )}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="relative p-5 sm:p-6 flex-1 flex flex-col justify-between gap-3 overflow-hidden">
                <BuildingConstructionWatermark />
                <div className="relative z-10 grid grid-cols-1 gap-3">
                  {buildingDesignServices.map((service) => {
                    const Icon = service.icon;
                    return (
                      <div
                        key={service.no}
                        className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-shade-1/25 hover:bg-emerald-50/85 border border-emerald-100 hover:border-primary/40 transition-all duration-300"
                      >
                        <div className="w-11 h-11 rounded-xl bg-primary/12 group-hover:bg-primary text-primary group-hover:text-white flex items-center justify-center shrink-0 transition-colors duration-300 shadow-xs">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-extrabold text-primary bg-white border border-emerald-200 px-2 py-0.5 rounded-full">
                              {service.no}
                            </span>
                            <h4
                              className={`text-[15.5px] sm:text-[16.5px] font-bold text-text-1 group-hover:text-primary transition-colors ${
                                isBn ? "font-bangla" : "font-primary"
                              }`}
                            >
                              {isBn ? service.titleBn : service.titleEn}
                            </h4>
                          </div>
                          <p
                            className={`text-[13.5px] sm:text-[14px] text-text-2 leading-relaxed mt-1 mb-0 ${
                              isBn ? "font-bangla" : "font-secondary"
                            }`}
                          >
                            {isBn ? service.descBn : service.descEn}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="relative z-10 pt-3 mt-1 border-t border-emerald-100 flex items-center justify-between gap-3">
                  <span
                    className={`text-[13px] font-semibold text-text-2 ${
                      isBn ? "font-bangla" : ""
                    }`}
                  >
                    {t(
                      "আধুনিক ইঞ্জিনিয়ারিং ও স্থাপত্য উৎকর্ষতা",
                      "Engineering & Architectural Excellence"
                    )}
                  </span>
                  <Link
                    href="/contact"
                    className={`inline-flex items-center gap-1.5 text-[13px] font-bold tracking-wide text-primary hover:text-text-1 transition-colors ${
                      isBn ? "font-bangla" : "uppercase"
                    }`}
                  >
                    <span>{t("পরামর্শ নিন", "Consult Now")}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: S. Alom EGP Tender Consultant */}
            <div className="bg-white/95 backdrop-blur-xs rounded-[28px] border border-emerald-200/90 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
              <div className="bg-gradient-to-r from-[#0f3d2e] via-[#1b5e3f] to-primary px-5 sm:px-6 py-5 text-white">
                <div className="flex items-center gap-3.5 sm:gap-4">
                  <div className="h-13 sm:h-15 px-2.5 rounded-2xl bg-white/95 border border-white/60 shadow-sm flex items-center justify-center shrink-0">
                    <EgpWatermarkLogo className="h-7 sm:h-9 w-auto object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        {t(
                          "ই-জিপি টেন্ডার ও লাইসেন্স সেবা",
                          "EGP Tender & License Services"
                        )}
                      </span>
                    </div>
                    <h3
                      className={`text-[20px] sm:text-[23px] font-bold leading-snug text-white ${
                        isBn ? "font-bangla" : "font-primary"
                      }`}
                    >
                      {t(
                        "এস. আলম ইজিপি-টেন্ডার কন্সালটেন্ট",
                        "S. Alom EGP Tender Consultant"
                      )}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="relative p-5 sm:p-6 flex-1 flex flex-col justify-between gap-3 overflow-hidden">
                <EgpCardWatermark />
                <div className="relative z-10 grid grid-cols-1 gap-3">
                  {egpTenderServices.map((service) => {
                    const Icon = service.icon;
                    return (
                      <div
                        key={service.no}
                        className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-shade-1/25 hover:bg-emerald-50/85 border border-emerald-100 hover:border-primary/40 transition-all duration-300"
                      >
                        <div className="w-11 h-11 rounded-xl bg-primary/12 group-hover:bg-primary text-primary group-hover:text-white flex items-center justify-center shrink-0 transition-colors duration-300 shadow-xs">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-extrabold text-primary bg-white border border-emerald-200 px-2 py-0.5 rounded-full">
                              {service.no}
                            </span>
                            <h4
                              className={`text-[15.5px] sm:text-[16.5px] font-bold text-text-1 group-hover:text-primary transition-colors ${
                                isBn ? "font-bangla" : "font-primary"
                              }`}
                            >
                              {isBn ? service.titleBn : service.titleEn}
                            </h4>
                          </div>
                          <p
                            className={`text-[13.5px] sm:text-[14px] text-text-2 leading-relaxed mt-1 mb-0 ${
                              isBn ? "font-bangla" : "font-secondary"
                            }`}
                          >
                            {isBn ? service.descBn : service.descEn}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="relative z-10 pt-3 mt-1 border-t border-emerald-100 flex items-center justify-between gap-3">
                  <span
                    className={`text-[13px] font-semibold text-text-2 ${
                      isBn ? "font-bangla" : ""
                    }`}
                  >
                    {t(
                      "বিশ্বস্ত ই-জিপি ও লাইসেন্সিং পার্টনার",
                      "Trusted EGP & Licensing Partner"
                    )}
                  </span>
                  <Link
                    href="/egp-notice"
                    className={`inline-flex items-center gap-1.5 text-[13px] font-bold tracking-wide text-primary hover:text-text-1 transition-colors ${
                      isBn ? "font-bangla" : "uppercase"
                    }`}
                  >
                    <span>{t("নোটিশ দেখুন", "Browse Notices")}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Services;
