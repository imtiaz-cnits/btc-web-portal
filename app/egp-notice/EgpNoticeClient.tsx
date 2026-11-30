"use client";

import React, { useState, useEffect } from "react";
import NoticeTable from "@/components/NoticeTable";
import PageBackgroundWatermark from "@/components/PageBackgroundWatermark";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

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

export default function EgpNoticeClient({ initialNotices }: EgpNoticeClientProps) {
  const [activeTab, setActiveTab] = useState("LTM");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const tabs = [
    { value: "LTM", label: "Live LTM" },
    { value: "OTM", label: "Live OTM" },
    { value: "Lottery Pending", label: "Lottery Pending" },
    { value: "Lottery Result", label: "Lottery Result" },
  ];

  const filteredNotices = initialNotices.filter(
    (n) => n.category.toLowerCase() === activeTab.toLowerCase()
  );

  // Reset page when tab changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const totalPages = Math.ceil(filteredNotices.length / itemsPerPage);
  const paginatedNotices = filteredNotices.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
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
    <div className="egp_notice_page relative min-h-screen overflow-x-clip">
      <PageBackgroundWatermark variant="modern" />

      <div className="relative z-10">
        {/* Tabs System */}
        <div className="tab_section pt-6 pb-4">
          <div className="custom-container text-center">
            <div className="text-center mb-4">
              <h3 className="text-primary font-bold uppercase tracking-widest text-xs mb-1">
                Tender Information
              </h3>
              <h2 className="text-[18px] font-bold text-text-1 uppercase">
                Browse Notices
              </h2>
            </div>

            <div className="inline-flex flex-wrap justify-center gap-1.5 bg-white/90 backdrop-blur-sm p-1.5 rounded-xl border border-emerald-200/70 shadow-sm">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`px-3 sm:px-5 py-1 h-7 rounded-lg font-bold text-xs sm:text-[13px] transition-all duration-300 uppercase tracking-wide cursor-pointer ${activeTab.toLowerCase() === tab.value.toLowerCase()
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
        <div className="table_section mb-6">
          <div className="custom-container">
            <NoticeTable notices={paginatedNotices} category={activeTab} />
          </div>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 pb-12">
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
                className={`w-9 h-9 rounded-xl font-bold text-sm transition-all cursor-pointer ${currentPage === page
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
      </div>
    </div>
  );
}
