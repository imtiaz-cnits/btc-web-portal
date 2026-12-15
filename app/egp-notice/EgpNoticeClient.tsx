"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import NoticeTable from "@/components/NoticeTable";
import BtcLogoMark from "@/assets/icon/fav-logo.svg";
import PageBackgroundWatermark, {
  NoticeSectionAccentIcons,
} from "@/components/PageBackgroundWatermark";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCounter } from "@/lib/hooks/use-gsap";
import { useLanguage } from "@/lib/LanguageContext";
import {
  BlueprintCornerFrame,
  BtcLogoCardWatermark,
  EgpCardWatermark,
  EgpWatermarkLogo,
} from "@/components/ServiceCardWatermarks";
import {
  ShieldCheck,
  UserCheck,
  FileSpreadsheet,
  BadgeCheck,
  ReceiptText,
  Briefcase,
  Calculator,
  ArrowUpRight,
  FileCheck2,
  FileText,
  Send,
  Award,
  CalendarClock,
  Sparkles,
} from "lucide-react";

interface NoticeItem {
  id: string;
  no: string;
  title: string;
  date: string;
  publishDate?: string;
  lotteryDate?: string;
  year?: string;
  fileUrl: string;
  category: string;
  tableData?: string | null;
}

interface EgpNoticeClientProps {
  initialNotices: NoticeItem[];
}

const egpConsultancyServices = [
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

const newLicenseDepartments = [
  { no: "০১", name: "স্থানীয় সরকার প্রকৌশলী অধিদপ্তর", code: "LGED" },
  { no: "০২", name: "শিক্ষা প্রকৌশলী অধিদপ্তর", code: "EED" },
  { no: "০৩", name: "জেলা পরিষদ অধিদপ্তর", code: "Zilla Parishad" },
  { no: "০৪", name: "পানি উন্নয়ন অধিদপ্তর", code: "BWDB" },
  { no: "০৫", name: "সড়ক ও জনপথ অধিদপ্তর", code: "RHD" },
  { no: "০৬", name: "ক্ষুদ্র ও কুটির শিল্প অধিদপ্তর", code: "BSCIC" },
  { no: "০৭", name: "বরেন্দ্র অধিদপ্তর - রাজশাহী", code: "BMDA" },
  { no: "০৮", name: "কৃষি উন্নয়ন কর্পোরেশন অধিদপ্তর", code: "BADC" },
  { no: "০৯", name: "গণপূর্ত অধিদপ্তর (C Category)", code: "PWD" },
  { no: "১০", name: "প্রধান বিদ্যুৎ পরিদর্শক দপ্তর", code: "ABC" },
  { no: "১১", name: "Combined গণপূর্ত অধিদপ্তর", code: "PWD" },
  { no: "১২", name: "স্বাস্থ্য প্রকৌশলী অধিদপ্তর", code: "HED" },
  { no: "১৩", name: "জনস্বাস্থ্য প্রকৌশলী অধিদপ্তর", code: "DPHE" },
  { no: "১৪", name: "খাদ্য অধিদপ্তর", code: "FOOD" },
  { no: "১৫", name: "বাংলাদেশ অভ্যন্তরীণ নৌ পরিবহন কর্তৃপক্ষ", code: "BIWTA" },
  { no: "১৬", name: "পাবনা পৌরসভা", code: "Pourashava" },
];

export default function EgpNoticeClient({
  initialNotices,
}: EgpNoticeClientProps) {
  const [activeTab, setActiveTab] = useState("LTM");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const experienceCounterRef = useRef<HTMLDivElement>(null);
  const { isBn, t } = useLanguage();

  const experienceCounters = useMemo(
    () => [
      { id: "notice-tenders", target: 1200, format: "indian" as const },
      { id: "notice-submissions", target: 350000, format: "indian" as const },
      { id: "notice-success", target: 99.99, format: "decimal2" as const },
      { id: "notice-years", target: 11, format: "plain" as const },
    ],
    []
  );

  const { counterRefs } = useCounter(experienceCounters, experienceCounterRef);

  const tabs = [
    { value: "LTM", label: t("লাইভ এলটিএম", "Live LTM") },
    { value: "OTM", label: t("লাইভ ওটিএম", "Live OTM") },
    { value: "Lottery Pending", label: t("লটারী পেন্ডিং", "Lottery Pending") },
    { value: "Lottery Result", label: t("লটারী রেজাল্ট", "Lottery Result") },
  ];

  const filteredNotices = initialNotices.filter(
    (n) => n.category.toLowerCase() === activeTab.toLowerCase()
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, currentPage]);

  const totalPages = Math.ceil(filteredNotices.length / itemsPerPage);
  const paginatedNotices = filteredNotices.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const selectors = [
        ".breadcrumb_section",
        ".tab_section",
        ".table_section",
      ];

      selectors.forEach((sel) => {
        gsap.fromTo(
          sel,
          { y: 50, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1,
            scrollTrigger: {
              trigger: sel,
              start: "top 90%",
              toggleActions: "play none none none",
            },
          }
        );
      });

      setTimeout(() => ScrollTrigger.refresh(), 500);
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="egp_notice_page relative h-auto pb-8 sm:pb-12 overflow-x-clip">
      <PageBackgroundWatermark variant="modern" />

      <div className="relative z-10">
        <div className="relative overflow-hidden">
          <NoticeSectionAccentIcons />
          {/* Blueprint Corner-Framed Hero Title (Centered, Uppercase, Red & Purple White-Outlined) + Tabs System */}
          <div className="tab_section pt-4 pb-3 relative z-10">
            <div className="custom-container text-center">
              <div className="w-full max-w-[1360px] mx-auto flex flex-col md:flex-row items-center justify-center gap-3 md:gap-5 lg:gap-7 text-center mb-3.5">
                {/* Desktop Left Company Logo (BTC — matches title box height, dynamically responsive) */}
                <div className="hidden md:flex items-center justify-center shrink-0">
                  <Image
                    src={BtcLogoMark}
                    alt="BTC Logo"
                    width={104}
                    height={126}
                    priority
                    className="h-[88px] lg:h-[108px] xl:h-[120px] w-auto object-contain drop-shadow-xs"
                  />
                </div>

                {/* Mobile Responsive Logos Row */}
                <div className="flex md:hidden items-center justify-center gap-4">
                  <Image
                    src={BtcLogoMark}
                    alt="BTC Logo"
                    width={48}
                    height={58}
                    priority
                    className="h-[42px] sm:h-[52px] w-auto object-contain drop-shadow-xs"
                  />
                  <span
                    aria-hidden="true"
                    className="w-[1.5px] h-7 bg-gradient-to-b from-transparent via-primary/50 to-transparent"
                  />
                  <EgpWatermarkLogo className="h-[34px] sm:h-[42px] w-auto object-contain drop-shadow-xs" />
                </div>

                <BlueprintCornerFrame>
                  <div className="flex flex-col items-center text-center gap-1.5">
                    <h2
                      className={`hero-outline-text text-[24px] sm:text-[32px] lg:text-[38px] font-extrabold uppercase text-[#dc2626] mb-0 leading-[1.2] tracking-tight ${
                        isBn ? "font-bangla" : "font-primary"
                      }`}
                    >
                      {t(
                        "এস. আলম ইজিপি-টেন্ডার কনসালটেন্ট",
                        "S. ALOM EGP TENDER CONSULTANT"
                      )}
                    </h2>
                    <h1
                      className={`hero-outline-text text-[23px] sm:text-[30px] lg:text-[35px] font-extrabold uppercase text-[#7e22ce] mb-0 leading-[1.2] tracking-tight ${
                        isBn ? "font-bangla" : "font-primary"
                      }`}
                    >
                      {t("ইজিপি টেন্ডার নোটিশ", "EGP TENDER NOTICES")}
                    </h1>
                    <div
                      className={`inline-flex items-center justify-center bg-white px-5 sm:px-7 py-1.5 rounded-full border border-emerald-200/80 shadow-sm text-[13.5px] sm:text-[15.5px] font-bold uppercase text-emerald-800 mt-1.5 leading-snug ${
                        isBn ? "font-bangla" : "font-secondary tracking-wide"
                      }`}
                    >
                      {t(
                        "সকল চলমান এলটিএম, ওটিএম ও লটারী নোটিশ সমূহ",
                        "ALL ONGOING LTM, OTM & LOTTERY NOTICES"
                      )}
                    </div>
                  </div>
                </BlueprintCornerFrame>

                {/* Desktop Right Company Logo (EGP — matches title box height, dynamically responsive) */}
                <div className="hidden md:flex items-center justify-center shrink-0">
                  <EgpWatermarkLogo className="h-[62px] lg:h-[76px] xl:h-[84px] w-auto object-contain drop-shadow-xs" />
                </div>
              </div>

              <div className="inline-flex flex-wrap justify-center gap-1.5 bg-white/90 backdrop-blur-sm p-1.5 rounded-xl border border-emerald-200/70 shadow-sm">
                {tabs.map((tab) => (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className={`px-3.5 sm:px-5 py-1.5 min-h-[34px] rounded-lg font-bold text-[13px] sm:text-[14.5px] transition-all duration-300 tracking-wide cursor-pointer ${
                      isBn ? "font-bangla" : "uppercase"
                    } ${
                      activeTab.toLowerCase() === tab.value.toLowerCase()
                        ? "bg-primary text-white shadow-md"
                        : "bg-transparent text-text-2 hover:bg-shade-1"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Notices Table */}
          <div className="table_section mb-4 relative z-10">
            <div className="custom-container">
              <NoticeTable notices={paginatedNotices} category={activeTab} />
            </div>
          </div>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 pt-4 pb-4">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-9 h-9 rounded-xl bg-white/90 border border-emerald-200/70 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <i className="fa-solid fa-chevron-left"></i>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-9 h-9 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                  currentPage === page
                    ? "bg-primary text-white shadow-lg"
                    : "bg-white/90 border border-emerald-200/70 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-9 h-9 rounded-xl bg-white/90 border border-emerald-200/70 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <i className="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        )}

        {/* Section: এস. আলম ই-জিপি সেবাসমূহ */}
        <section id="egp-services" className="pt-10 pb-8">
          <div className="custom-container mx-auto px-3">
            <div className="relative bg-shade-1 lg:rounded-[64px] rounded-[32px] lg:py-[46px] py-[28px] px-4 sm:px-6 lg:px-[36px] overflow-hidden border border-emerald-200/75 shadow-sm">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -top-16 w-56 h-56 rounded-full bg-emerald-200/30 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -bottom-16 w-56 h-56 rounded-full bg-emerald-200/30 blur-3xl"
              />

              {/* Heading Wrap */}
              <div className="relative text-center mb-9 z-10">
                <span
                  className={`inline-block text-[13px] sm:text-[14px] font-semibold text-secondary bg-primary px-[22px] py-[5px] rounded-[30px] tracking-wider shadow-sm ${
                    isBn ? "font-bangla" : "font-primary uppercase"
                  }`}
                >
                  {t("আমাদের সেবাসমূহ", "WHAT WE OFFER")}
                </span>
                <h2
                  className={`text-[28px] sm:text-[36px] font-bold text-text-1 pt-[14px] max-w-[760px] mx-auto tracking-tight ${
                    isBn ? "font-bangla" : "font-primary"
                  }`}
                >
                  {t("এস. আলম ই-জিপি সেবাসমূহ", "S. Alom EGP Services")}
                </h2>
                <p
                  className={`text-[14.5px] sm:text-[15.5px] text-text-2 mt-1.5 max-w-[640px] mx-auto ${
                    isBn ? "font-bangla" : "font-secondary"
                  }`}
                >
                  {t(
                    "ই-জিপি টেন্ডার সাবমিশন, রেজিস্ট্রেশন ও সকল সরকারি ডিপার্টমেন্টের নতুন লাইসেন্স প্রোফাইল সেবা",
                    "Complete EGP Tender Submission, Registration & New Government Department License Profile Services"
                  )}
                </p>
              </div>

              {/* 2-Column Equal Stretched Cards */}
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
                {/* LEFT CARD */}
                <div className="h-full bg-white/95 backdrop-blur-xs rounded-[28px] border border-emerald-200/90 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
                  <div className="bg-gradient-to-r from-[#0f3d2e] via-[#1b5e3f] to-primary px-5 sm:px-6 py-5 text-white shrink-0">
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
                            "এস. আলম ইজিপি-টেন্ডার কনসালটেন্ট",
                            "S. Alom EGP Tender Consultant"
                          )}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="relative p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 overflow-hidden">
                    <BtcLogoCardWatermark />
                    <div className="relative z-10 flex-1 flex flex-col justify-between gap-3">
                      {egpConsultancyServices.map((service) => {
                        const Icon = service.icon;
                        return (
                          <div
                            key={service.no}
                            className="group flex-1 flex items-center gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-shade-1/25 hover:bg-emerald-50/85 border border-emerald-100 hover:border-primary/40 transition-all duration-300"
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

                    <div className="relative z-10 pt-3 mt-1 border-t border-emerald-100 flex items-center justify-between gap-3 shrink-0">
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
                        href="/contact"
                        className={`inline-flex items-center gap-1.5 text-[13px] font-bold tracking-wide text-primary hover:text-text-1 transition-colors ${
                          isBn ? "font-bangla" : "uppercase"
                        }`}
                      >
                        <span>{t("যোগাযোগ করুন", "Contact Us")}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* RIGHT CARD: নতুন লাইসেন্স এর তালিকা (1-Column Clean List View) */}
                <div className="h-full bg-white/95 backdrop-blur-xs rounded-[28px] border border-emerald-200/90 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
                  <div className="bg-gradient-to-r from-[#1f5c3a] via-primary to-[#438e53] px-5 sm:px-6 py-5 text-white shrink-0">
                    <div className="flex items-center gap-3.5 sm:gap-4">
                      <div className="h-13 sm:h-15 px-2.5 rounded-2xl bg-white/95 border border-white/60 shadow-sm flex items-center justify-center shrink-0">
                        <EgpWatermarkLogo className="h-7 sm:h-9 w-auto object-contain" />
                      </div>
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>
                            {t(
                              "সরকারি দপ্তর তালিকাভুক্তি",
                              "Government Department Enlistment"
                            )}
                          </span>
                        </div>
                        <h3
                          className={`text-[20px] sm:text-[23px] font-bold leading-snug text-white ${
                            isBn ? "font-bangla" : "font-primary"
                          }`}
                        >
                          {t("নতুন লাইসেন্স এর তালিকা", "New License Department List")}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="relative p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 overflow-hidden">
                    <EgpCardWatermark />
                    <div className="relative z-10 flex-1 flex flex-col justify-between gap-2">
                      {newLicenseDepartments.map((dept) => (
                        <div
                          key={dept.no}
                          className="group flex-1 flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-shade-1/25 hover:bg-emerald-50/90 border border-emerald-100 hover:border-primary/45 transition-all duration-200"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-primary/15 group-hover:bg-primary text-primary group-hover:text-white text-[11.5px] font-extrabold font-bangla shrink-0 transition-colors">
                              {dept.no}
                            </span>
                            <span className="text-[14px] sm:text-[14.5px] font-bold text-slate-800 font-bangla leading-snug">
                              {dept.name}
                            </span>
                          </div>
                          <span className="text-[11px] font-extrabold text-emerald-800 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                            {dept.code}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="relative z-10 pt-3 mt-1 border-t border-emerald-100 flex items-center justify-between gap-3 shrink-0">
                      <span
                        className={`text-[13px] font-semibold text-text-2 ${
                          isBn ? "font-bangla" : ""
                        }`}
                      >
                        {t(
                          "সকল সরকারি দপ্তরের নতুন লাইসেন্স ও নবায়ন",
                          "New Enlistment & Renewal for All Departments"
                        )}
                      </span>
                      <a
                        href="https://wa.me/8801972805086"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:text-text-1 transition-colors whitespace-nowrap"
                      >
                        <span>WhatsApp</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Experience & Counter Section (BTC Project Green & Clean Light Theme) */}
        <section className="pt-8 pb-4">
          <div className="custom-container mx-auto px-3">
            <div className="relative rounded-[32px] bg-gradient-to-br from-[#f4fff2] via-white to-[#ecfdf5] border border-emerald-200/90 shadow-[0_14px_42px_rgba(90,164,105,0.12)] overflow-hidden px-5 sm:px-10 py-10 sm:py-12 text-center">
              {/* Top BTC Brand Accent Strip */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary via-emerald-500 to-teal-500"
              />
              {/* Soft Ambient Decorative Glows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-200/35 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-green-200/30 blur-3xl"
              />

              <div className="relative z-10">
                <span
                  className={`inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-primary text-white text-[13px] sm:text-[14px] font-bold tracking-wide shadow-sm mb-3 ${
                    isBn ? "font-bangla" : "uppercase font-primary"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                  <span>{t("স্বাগতম", "Welcome")}</span>
                </span>

                <h2
                  className={`text-[28px] sm:text-[38px] lg:text-[42px] font-extrabold text-text-1 leading-tight ${
                    isBn ? "font-bangla" : "font-primary"
                  }`}
                >
                  {t(
                    "টেন্ডার আপনার, দায়িত্ব আমাদের",
                    "Your Tender, Our Responsibility"
                  )}
                </h2>

                {/* Highlighted Larger Experience Headlines (div used so global p styles never override color/size) */}
                <div
                  className={`text-[21px] sm:text-[26px] lg:text-[30px] font-extrabold text-emerald-700 mt-3 leading-snug ${
                    isBn ? "font-bangla" : "font-primary"
                  }`}
                >
                  {t(
                    "অভিজ্ঞতা, নির্ভুলতা ও আস্থার সাথে ১১ বছর (২০১৫ – ২০২৬)।",
                    "11 Years of Experience, Accuracy & Trust (2015 – 2026)."
                  )}
                </div>

                <div className="mt-4 max-w-3xl mx-auto px-5 py-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200/90 shadow-2xs">
                  <div
                    className={`text-[17px] sm:text-[20px] lg:text-[22px] font-bold text-slate-800 leading-relaxed ${
                      isBn ? "font-bangla" : "font-secondary"
                    }`}
                  >
                    {t(
                      "বিল্ডিং ডিজাইন এবং টেন্ডার সংক্রান্ত সকল সেবা নিয়ে আপনাদের সাথে পথ চলা ১১ বছর চলছে।",
                      "Walking together with you for 11 years with complete building design and EGP tender services."
                    )}
                  </div>
                </div>

                {/* BTC Project Theme Counter Cards */}
                <div
                  ref={experienceCounterRef}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mt-9 max-w-5xl mx-auto"
                >
                  {/* Card 1: Total Tender 1,200+ */}
                  <div className="group relative rounded-2xl bg-white hover:bg-shade-1/70 border border-emerald-200/90 p-5 text-center transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-md overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-emerald-400" />
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-primary flex items-center justify-center mx-auto mb-3 group-hover:bg-primary group-hover:text-white transition-colors">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="text-[28px] sm:text-[34px] font-extrabold text-text-1 font-primary leading-none whitespace-nowrap">
                      <span
                        ref={(el) => {
                          if (el) counterRefs.current["notice-tenders"] = el;
                        }}
                      >
                        0
                      </span>
                      <span className="text-primary">+</span>
                    </div>
                    <div
                      className={`text-[13.5px] font-bold text-text-2 mt-2 ${
                        isBn ? "font-bangla" : "uppercase tracking-wider"
                      }`}
                    >
                      {t("মোট ই-জিপি ক্লায়েন্ট", "Total EGP Clients")}
                    </div>
                  </div>

                  {/* Card 2: Total Tender Submission 3,50,000 */}
                  <div className="group relative rounded-2xl bg-white hover:bg-shade-1/70 border border-emerald-200/90 p-5 text-center transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-md overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-500" />
                    <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto mb-3 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                      <Send className="w-5 h-5" />
                    </div>
                    <div className="text-[28px] sm:text-[34px] font-extrabold text-text-1 font-primary leading-none whitespace-nowrap">
                      <span
                        ref={(el) => {
                          if (el) counterRefs.current["notice-submissions"] = el;
                        }}
                      >
                        0
                      </span>
                    </div>
                    <div
                      className={`text-[13.5px] font-bold text-text-2 mt-2 ${
                        isBn ? "font-bangla" : "uppercase tracking-wider"
                      }`}
                    >
                      {t("মোট টেন্ডার সাবমিশন", "Total Tender Submission")}
                    </div>
                  </div>

                  {/* Card 3: Success Rate 99.99% */}
                  <div className="group relative rounded-2xl bg-white hover:bg-shade-1/70 border border-emerald-200/90 p-5 text-center transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-md overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-green-500" />
                    <div className="w-11 h-11 rounded-xl bg-green-50 border border-green-200 text-green-700 flex items-center justify-center mx-auto mb-3 group-hover:bg-green-600 group-hover:text-white transition-colors">
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="text-[28px] sm:text-[34px] font-extrabold text-text-1 font-primary leading-none whitespace-nowrap">
                      <span
                        ref={(el) => {
                          if (el) counterRefs.current["notice-success"] = el;
                        }}
                      >
                        0.00
                      </span>
                      <span className="text-primary">%</span>
                    </div>
                    <div
                      className={`text-[13.5px] font-bold text-text-2 mt-2 ${
                        isBn ? "font-bangla" : "uppercase tracking-wider"
                      }`}
                    >
                      {t("সফলতার হার", "Success Rate")}
                    </div>
                  </div>

                  {/* Card 4: 11 Years (2015 – 2026) */}
                  <div className="group relative rounded-2xl bg-white hover:bg-shade-1/70 border border-emerald-200/90 p-5 text-center transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-md overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-lime-500" />
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <CalendarClock className="w-5 h-5" />
                    </div>
                    <div className="text-[28px] sm:text-[34px] font-extrabold text-text-1 font-primary leading-none whitespace-nowrap">
                      <span
                        ref={(el) => {
                          if (el) counterRefs.current["notice-years"] = el;
                        }}
                      >
                        0
                      </span>{" "}
                      <span className="text-primary text-[22px] sm:text-[26px]">
                        {t("বছর", "Years")}
                      </span>
                    </div>
                    <div className="text-[13.5px] font-bold text-emerald-700 mt-2 tracking-wide">
                      2015 – 2026
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
