"use client";

import React, { useState } from "react";
import Link from "next/link";
import NoticeTable from "./NoticeTable";

interface Notice {
  id: string;
  title: string;
  date: string;
  publishDate?: string;
  lotteryDate?: string;
  year?: string;
  fileUrl: string;
  category: string;
  tableData?: string | null;
}

interface HomeNoticesSectionProps {
  notices: Notice[];
}

export default function HomeNoticesSection({ notices }: HomeNoticesSectionProps) {
  const [activeTab, setActiveTab] = useState("LTM");
  const tabs = [
    { value: "LTM", label: "Live LTM" },
    { value: "OTM", label: "Live OTM" },
    { value: "Lottery Pending", label: "Lottery Pending" },
    { value: "Lottery Result", label: "Lottery Result" },
  ];

  // Filter notices by category
  const filtered = notices.filter(
    (n) => n.category.toLowerCase() === activeTab.toLowerCase()
  );

  // Show only latest 5 notices on home page
  const latestNotices = filtered.slice(0, 5);

  return (
    <section className="bg-transparent relative z-10 pb-8">
      <div className="custom-container">

        {/* Categories Tab selector */}
        <div className="flex justify-center mb-5 select-none">
          <div className="inline-flex flex-wrap justify-center gap-1.5 bg-white/90 backdrop-blur-sm p-1.5 rounded-xl border border-emerald-200/70 shadow-sm">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`px-3.5 py-1.5 min-h-[34px] sm:px-5 rounded-lg font-bold text-[13px] sm:text-[14.5px] transition-all duration-300 uppercase tracking-wide cursor-pointer ${activeTab.toLowerCase() === tab.value.toLowerCase()
                  ? "bg-primary text-white shadow-md"
                  : "bg-transparent text-text-2 hover:bg-shade-1"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notices Table / Grid using shared NoticeTable */}
        <div className="mb-8">
          <NoticeTable notices={latestNotices} category={activeTab} />
        </div>

        {/* View All Notice Button */}
        <div className="flex justify-center mt-10">
          <Link
            href="/egp-notice"
            className="contact_btn cursor-pointer relative inline-flex items-center justify-center px-10 py-4 overflow-hidden tracking-tighter text-white bg-primary rounded-tl-lg rounded-tr-lg rounded-bl-0 rounded-br-lg group transition-all duration-300 shadow-lg shadow-green-600/20 active:scale-95"
          >
            <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-text-1 group-hover:h-full"></span>
            <span className="relative text-base font-semibold text-white transition-colors duration-300 uppercase flex items-center gap-2">
              <span>View All Notice</span>
              <i className="fa-solid fa-arrow-right relative z-10 transition-colors duration-300"></i>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
