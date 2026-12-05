"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import NoticeTable from "@/components/NoticeTable";
import PageBackgroundWatermark, {
  NoticeSectionAccentIcons,
} from "@/components/PageBackgroundWatermark";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCounter } from "@/lib/hooks/use-gsap";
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
  MapPin,
  Mail,
  PhoneCall,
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
    title: "e-GP Registration",
    description:
      "End-to-end e-GP portal registration, document verification, and contractor profile activation.",
    icon: UserCheck,
  },
  {
    no: "02",
    title: "e-Tender (LTM/OTM) Submission",
    description:
      "Accurate, timely LTM & OTM tender preparation, schedule processing, and secure online submission.",
    icon: FileSpreadsheet,
  },
  {
    no: "03",
    title: "e-Tin Registration",
    description:
      "Fast and reliable Taxpayer Identification Number (e-TIN) registration and certificate update.",
    icon: BadgeCheck,
  },
  {
    no: "04",
    title: "VAT (BIN) Registration",
    description:
      "Complete Business Identification Number (BIN) registration and VAT compliance documentation.",
    icon: ReceiptText,
  },
  {
    no: "05",
    title: "Gov. Department License Profile",
    description:
      "Enlistment and contractor license profile setup for PWD, LGED, RHD, BWDB, BADC, EED & more.",
    icon: Briefcase,
  },
  {
    no: "06",
    title: "Rate Analysis",
    description:
      "Detailed BOQ item costing and competitive tender rate analysis for maximum winning precision.",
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

  const experienceCounters = useMemo(
    () => [
      { id: "notice-tenders", target: 550000, format: "indian" as const },
      { id: "notice-clients", target: 700, format: "plain" as const },
      { id: "notice-projects", target: 200, format: "plain" as const },
      { id: "notice-years", target: 11, format: "plain" as const },
    ],
    [],
  );

  const { counterRefs } = useCounter(experienceCounters, experienceCounterRef);

  const tabs = [
    { value: "LTM", label: "Live LTM" },
    { value: "OTM", label: "Live OTM" },
    { value: "Lottery Pending", label: "Lottery Pending" },
    { value: "Lottery Result", label: "Lottery Result" },
  ];

  const filteredNotices = initialNotices.filter(
    (n) => n.category.toLowerCase() === activeTab.toLowerCase(),
  );

  // Reset page when tab changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  // Refresh ScrollTrigger positions when table length changes (tabs/pagination)
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, currentPage]);

  const totalPages = Math.ceil(filteredNotices.length / itemsPerPage);
  const paginatedNotices = filteredNotices.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let ctx = gsap.context(() => {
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
          },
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
          {/* Tabs System */}
          <div className="tab_section pt-4 pb-3 relative z-10">
            <div className="custom-container text-center">
              <div className="text-center mb-2.5">
                <h1 className="text-[20px] sm:text-[24px] font-bold text-black mb-[2px] font-bangla leading-[1.3] tracking-tight">
                  ইজিপি টেন্ডার নোটিশ
                </h1>
                <p className="text-[14px] sm:text-[15px] font-semibold text-primary mb-0 font-bangla leading-[1.35]">
                  সকল চলমান এলটিএম, ওটিএম ও লটারি নোটিশ সমূহ
                </p>
              </div>

              <div className="inline-flex flex-wrap justify-center gap-1.5 bg-white/90 backdrop-blur-sm p-1.5 rounded-xl border border-emerald-200/70 shadow-sm">
                {tabs.map((tab) => (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className={`px-3.5 sm:px-5 py-1.5 min-h-[34px] rounded-lg font-bold text-[13px] sm:text-[14.5px] transition-all duration-300 uppercase tracking-wide cursor-pointer ${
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

        {/* Section: S. Alom e-GP সেবাসমূহ (Same WHAT WE OFFER design — Left: S. Alom e-GP Tender Consultant, Right: নতুন লাইসেন্স এর তালিকা) */}
        <section id="egp-services" className="pt-10 pb-8">
          <div className="custom-container mx-auto px-3">
            <div className="relative bg-shade-1 lg:rounded-[64px] rounded-[32px] lg:py-[46px] py-[28px] px-4 sm:px-6 lg:px-[36px] overflow-hidden border border-emerald-200/75 shadow-sm">
              {/* Subtle Decorative Accent Circles */}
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
                <span className="inline-block text-[13px] sm:text-[14px] font-semibold font-primary text-secondary bg-primary px-[22px] py-[5px] rounded-[30px] uppercase tracking-wider shadow-sm">
                  WHAT WE OFFER
                </span>
                <h2 className="text-[28px] sm:text-[36px] font-bold font-bangla text-text-1 pt-[14px] max-w-[760px] mx-auto tracking-tight">
                  এস. আলম ই-জিপি সেবাসমূহ
                </h2>
                <p className="text-[14.5px] sm:text-[15.5px] text-text-2 font-bangla mt-1.5 max-w-[640px] mx-auto">
                  ই-জিপি টেন্ডার সাবমিশন, রেজিস্ট্রেশন ও সকল সরকারি ডিপার্টমেন্টের নতুন লাইসেন্স প্রোফাইল সেবা
                </p>
              </div>

              {/* 2-Column Cards: Left = S. Alom e-GP Tender Consultant, Right = নতুন লাইসেন্স এর তালিকা (Equal Stretched Height) */}
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
                {/* LEFT CARD: S. Alom e-GP Tender Consultant */}
                <div className="h-full bg-white/95 backdrop-blur-xs rounded-[28px] border border-emerald-200/90 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
                  <div className="bg-gradient-to-r from-[#0f3d2e] via-[#1b5e3f] to-primary px-6 py-5 text-white shrink-0">
                    <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>e-GP Tender &amp; License Services</span>
                    </div>
                    <h3 className="text-[20px] sm:text-[23px] font-bold font-bangla leading-snug text-white">
                      এস. আলম ইজিপি-টেন্ডার কনসালটেন্ট
                    </h3>
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="flex-1 flex flex-col justify-between gap-3">
                      {egpConsultancyServices.map((service) => {
                        const Icon = service.icon;
                        return (
                          <div
                            key={service.no}
                            className="group flex-1 flex items-center gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-shade-1/55 hover:bg-emerald-50/90 border border-emerald-100 hover:border-primary/40 transition-all duration-300"
                          >
                            <div className="w-11 h-11 rounded-xl bg-primary/12 group-hover:bg-primary text-primary group-hover:text-white flex items-center justify-center shrink-0 transition-colors duration-300 shadow-xs">
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-extrabold text-primary bg-white border border-emerald-200 px-2 py-0.5 rounded-full">
                                  {service.no}
                                </span>
                                <h4 className="text-[15.5px] sm:text-[16.5px] font-bold font-primary text-text-1 group-hover:text-primary transition-colors">
                                  {service.title}
                                </h4>
                              </div>
                              <p className="text-[13.5px] sm:text-[14px] text-text-2 font-secondary leading-relaxed mt-1 mb-0">
                                {service.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-3 mt-1 border-t border-emerald-100 flex items-center justify-between gap-3 shrink-0">
                      <span className="text-[13px] font-semibold text-text-2">
                        Trusted e-GP &amp; Licensing Partner
                      </span>
                      <Link
                        href="/contact"
                        className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-primary hover:text-text-1 transition-colors"
                      >
                        <span>যোগাযোগ করুন</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* RIGHT CARD: নতুন লাইসেন্স এর তালিকা (1-Column Clean List View) */}
                <div className="h-full bg-white/95 backdrop-blur-xs rounded-[28px] border border-emerald-200/90 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
                  <div className="bg-gradient-to-r from-[#1f5c3a] via-primary to-[#438e53] px-6 py-5 text-white shrink-0">
                    <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2.5">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Government Department Enlistment</span>
                    </div>
                    <h3 className="text-[20px] sm:text-[23px] font-bold font-bangla leading-snug text-white">
                      নতুন লাইসেন্স এর তালিকা
                    </h3>
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="flex-1 flex flex-col justify-between gap-2">
                      {newLicenseDepartments.map((dept) => (
                        <div
                          key={dept.no}
                          className="group flex-1 flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-shade-1/55 hover:bg-emerald-50/95 border border-emerald-100 hover:border-primary/45 transition-all duration-200"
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

                    <div className="pt-3 mt-1 border-t border-emerald-100 flex items-center justify-between gap-3 shrink-0">
                      <span className="text-[13px] font-semibold text-text-2 font-bangla">
                        সকল সরকারি দপ্তরের নতুন লাইসেন্স ও নবায়ন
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

        {/* Section above Footer: Experience (2015-2026, 11 Years), Project Counters & Contact Strip (2nd Image Style, No Vector) */}
        <section className="pt-8 pb-4">
          <div className="custom-container mx-auto px-3">
            <div className="rounded-[28px] bg-white/95 backdrop-blur-xs border border-emerald-200/80 shadow-md shadow-emerald-950/5 overflow-hidden">
              {/* Top Welcome & 11 Years Experience Header */}
              <div className="px-6 sm:px-10 pt-9 pb-7 text-center">
                <span className="inline-block text-[13px] font-bold text-rose-600 font-bangla tracking-wide mb-2">
                  স্বাগতম
                </span>
                <h2 className="text-[26px] sm:text-[34px] font-extrabold text-slate-900 font-bangla leading-tight">
                  টেন্ডার আপনার, দায়িত্ব আমাদের
                </h2>
                <p className="text-[18px] sm:text-[22px] font-bold text-primary font-bangla mt-2">
                  অভিজ্ঞতা, নির্ভুলতা ও আস্থার সাথে ১১ বছর (২০১৫ – ২০২৬)।
                </p>
                <p className="text-[14.5px] sm:text-[15.5px] font-semibold text-slate-600 font-bangla mt-3 max-w-2xl mx-auto">
                  দীর্ঘ ১১ বছরের অভিজ্ঞতায় (২০১৫–২০২৬) টেন্ডার সংক্রান্ত সকল সেবায় সহযোগিতা করতে প্রতিশ্রুতিবদ্ধ।
                </p>

                {/* Project-Related Animated Counter Row (matching 2nd Image accent bar style) */}
                <div
                  ref={experienceCounterRef}
                  className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 mt-8 max-w-4xl mx-auto"
                >
                  {/* Counter 1: Total Tenders */}
                  <div className="flex items-center justify-center gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      <span className="w-1.5 h-10 rounded-full bg-emerald-500 -skew-x-12 inline-block" />
                      <span className="w-1.5 h-10 rounded-full bg-emerald-300 -skew-x-12 inline-block" />
                    </div>
                    <div className="text-left">
                      <div className="text-[22px] sm:text-[26px] font-extrabold text-slate-900 font-primary leading-none whitespace-nowrap">
                        <span
                          ref={(el) => {
                            if (el) counterRefs.current["notice-tenders"] = el;
                          }}
                        >
                          0
                        </span>
                        <span className="text-primary">+</span>
                      </div>
                      <div className="text-[11.5px] sm:text-[12px] font-bold text-slate-500 mt-1">
                        Total Tenders
                      </div>
                    </div>
                  </div>

                  {/* Counter 2: Design Clients */}
                  <div className="flex items-center justify-center gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      <span className="w-1.5 h-10 rounded-full bg-indigo-500 -skew-x-12 inline-block" />
                      <span className="w-1.5 h-10 rounded-full bg-blue-300 -skew-x-12 inline-block" />
                    </div>
                    <div className="text-left">
                      <div className="text-[22px] sm:text-[26px] font-extrabold text-slate-900 font-primary leading-none whitespace-nowrap">
                        <span
                          ref={(el) => {
                            if (el) counterRefs.current["notice-clients"] = el;
                          }}
                        >
                          0
                        </span>
                        <span className="text-primary">+</span>
                      </div>
                      <div className="text-[11.5px] sm:text-[12px] font-bold text-slate-500 mt-1">
                        Design Clients
                      </div>
                    </div>
                  </div>

                  {/* Counter 3: Projects */}
                  <div className="flex items-center justify-center gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      <span className="w-1.5 h-10 rounded-full bg-amber-500 -skew-x-12 inline-block" />
                      <span className="w-1.5 h-10 rounded-full bg-amber-300 -skew-x-12 inline-block" />
                    </div>
                    <div className="text-left">
                      <div className="text-[22px] sm:text-[26px] font-extrabold text-slate-900 font-primary leading-none whitespace-nowrap">
                        <span
                          ref={(el) => {
                            if (el) counterRefs.current["notice-projects"] = el;
                          }}
                        >
                          0
                        </span>
                        <span className="text-primary">+</span>
                      </div>
                      <div className="text-[11.5px] sm:text-[12px] font-bold text-slate-500 mt-1">
                        Projects
                      </div>
                    </div>
                  </div>

                  {/* Counter 4: 11 Years Experience (2015-2026) */}
                  <div className="flex items-center justify-center gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      <span className="w-1.5 h-10 rounded-full bg-rose-500 -skew-x-12 inline-block" />
                      <span className="w-1.5 h-10 rounded-full bg-rose-300 -skew-x-12 inline-block" />
                    </div>
                    <div className="text-left">
                      <div className="text-[22px] sm:text-[26px] font-extrabold text-slate-900 font-primary leading-none whitespace-nowrap">
                        <span
                          ref={(el) => {
                            if (el) counterRefs.current["notice-years"] = el;
                          }}
                        >
                          0
                        </span>{" "}
                        <span>Years</span>
                      </div>
                      <div className="text-[11.5px] sm:text-[12px] font-bold text-slate-500 mt-1">
                        2015 – 2026
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Contact Banner (Project Contact Info) */}
              <div className="bg-gradient-to-r from-[#f3fbf6] via-[#f8fafc] to-[#f0f9ff] border-t border-emerald-100 px-6 sm:px-10 py-7">
                <div className="text-center mb-6">
                  <span className="inline-block text-[12.5px] font-bold text-rose-600 font-bangla mb-1">
                    চলুন একসাথে কাজ করি
                  </span>
                  <h3 className="text-[20px] sm:text-[26px] font-extrabold text-slate-900 font-bangla leading-snug">
                    টেন্ডার সংক্রান্ত যেকোনো প্রয়োজনে যোগাযোগ করুন।
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
                  {/* Office Location */}
                  <div className="flex items-center gap-3.5 bg-white/90 rounded-2xl p-4 border border-emerald-100/90 shadow-2xs">
                    <span className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <MapPin className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 text-left">
                      <p className="text-[13px] font-bold text-slate-800 leading-snug m-0">
                        L.M.B Market-1st Floor (Bina-Bani Hall Side),
                      </p>
                      <p className="text-[12.5px] font-semibold text-slate-500 leading-snug m-0 mt-0.5">
                        Abdul Hamid Road, Pabna.
                      </p>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-center gap-3.5 bg-white/90 rounded-2xl p-4 border border-rose-100/90 shadow-2xs">
                    <span className="w-11 h-11 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Mail className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 text-left space-y-0.5">
                      <a
                        href="mailto:salomdhaka@gmail.com"
                        className="block text-[13px] font-bold text-slate-800 hover:text-primary transition-colors truncate"
                      >
                        salomdhaka@gmail.com
                      </a>
                      <a
                        href="mailto:info@egpbtc.com"
                        className="block text-[12.5px] font-semibold text-slate-500 hover:text-primary transition-colors truncate"
                      >
                        info@egpbtc.com
                      </a>
                    </div>
                  </div>

                  {/* Phone & WhatsApp */}
                  <div className="flex items-center gap-3.5 bg-white/90 rounded-2xl p-4 border border-sky-100/90 shadow-2xs">
                    <span className="w-11 h-11 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <PhoneCall className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 text-left space-y-0.5">
                      <a
                        href="tel:01711805086"
                        className="block text-[13px] font-bold text-slate-800 hover:text-primary transition-colors whitespace-nowrap"
                      >
                        01711-805086 (Shah Alom)
                      </a>
                      <a
                        href="tel:01711010929"
                        className="block text-[12.5px] font-semibold text-slate-600 hover:text-primary transition-colors whitespace-nowrap"
                      >
                        01711-010929 (Imran)
                      </a>
                      <a
                        href="https://wa.me/8801972805086"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-[12px] font-bold text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
                      >
                        WhatsApp: 01972-805086
                      </a>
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
