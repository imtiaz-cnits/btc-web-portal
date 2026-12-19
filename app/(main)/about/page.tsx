"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLanguage } from "@/lib/LanguageContext";
import {
  Award,
  Building2,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";

// Assets
import AboutHeroImage from "@/assets/img/about/about-theame-img.png";
import ShahAlomImage from "@/assets/img/about/shah alom 1.png";
import ImranHasanImage from "@/assets/img/about/imran hasan 1.png";
import RubelKhanImage from "@/assets/img/about/RUBEL KHAN 1.png";
import RashedImage from "@/assets/img/about/MD. RASHEDUJJAMAN 1.png";
import SazzadImage from "@/assets/img/about/MD SAZZAD HOSSAIN 1.png";
import GalleryImage1 from "@/assets/img/about/gallery1.png";
import GalleryImage2 from "@/assets/img/about/gallery2.png";
import GalleryImage3 from "@/assets/img/about/gallery3.png";
import GalleryImage4 from "@/assets/img/about/gallery4.png";

const staffTeamMembers = [
  {
    name: "RUBEL KHAN",
    role: "BTC AND S ALOM- EMPLOY",
    image: RubelKhanImage,
  },
  {
    name: "MD. RASHEDUJJAMAN",
    role: "BTC AND S ALOM- EMPLOY",
    image: RashedImage,
  },
  {
    name: "MD SAZZAD HOSSAIN",
    role: "BTC AND S ALOM- EMPLOY",
    image: SazzadImage,
  },
];

const AboutPage: React.FC = () => {
  const counterStatsRef = useRef<HTMLDivElement>(null);
  const { isBn, t } = useLanguage();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Counter Counting logic (supports Indian comma format, decimal2 for 99.99, and plain numbers)
      const counterNumbers = counterStatsRef.current?.querySelectorAll(".nmbr");
      if (counterNumbers && counterNumbers.length > 0) {
        counterNumbers.forEach((counter) => {
          const target = parseFloat(counter.getAttribute("data-target") || "0");
          const format = counter.getAttribute("data-format") || "plain";
          const proxy = { val: 0 };

          ScrollTrigger.create({
            trigger: counterStatsRef.current,
            start: "top 80%",
            toggleActions: "play none none none",
            once: true,
            onEnter: () => {
              gsap.to(proxy, {
                val: target,
                duration: 2,
                ease: "power2.out",
                onUpdate: () => {
                  if (format === "decimal2") {
                    counter.textContent = proxy.val.toFixed(2).replace(/\.00$/, "");
                  } else if (format === "indian") {
                    const num = Math.floor(proxy.val);
                    const str = num.toString();
                    counter.textContent =
                      str.length <= 3
                        ? str
                        : `${str
                            .slice(0, -3)
                            .replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${str.slice(-3)}`;
                  } else {
                    counter.textContent = Math.floor(proxy.val).toString();
                  }
                },
                onComplete: () => {
                  if (format === "decimal2") {
                    counter.textContent = target.toFixed(2).replace(/\.00$/, "");
                  } else if (format === "indian") {
                    const str = Math.floor(target).toString();
                    counter.textContent =
                      str.length <= 3
                        ? str
                        : `${str
                            .slice(0, -3)
                            .replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${str.slice(-3)}`;
                  } else {
                    counter.textContent = Math.floor(target).toString();
                  }
                },
              });
            },
          });
        });
      }

      // Simple Fade Up for all sections
      const items = [
        ".about_us .wrapper",
        ".about_us .contact_theame",
        ".counter_box1",
        ".counter_box2",
        ".counter_box3",
        ".counter_box4",
        ".overview_details",
        ".team",
      ];

      items.forEach((sel) => {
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
    <div className="about_page_wrapper overflow-hidden pb-20">
      {/* Modern Architectural About Hero Start */}
      <div className="about_us bg-[var(--secondary-color)] pt-6 pb-2 overflow-hidden">
        <div className="custom-container">
          <div className="relative rounded-[32px] bg-gradient-to-br from-[#eefcf3] via-white to-[#ecfdf5] border border-emerald-200/85 shadow-[0_18px_50px_rgba(90,164,105,0.12)] overflow-hidden p-6 sm:p-10 lg:p-12">
            {/* Subtle Architectural Grid & Ambient Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(90,164,105,0.28) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-300/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-primary/20 blur-3xl"
            />
            {/* Top Brand Accent Bar */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary via-emerald-500 to-teal-500"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Modern Hero Content */}
              <div className="wrapper lg:col-span-7 text-left space-y-5">
                {/* Breadcrumb Pill */}
                <div className="inline-flex items-center gap-2 bg-white/95 backdrop-blur-sm border border-emerald-200/90 px-4 py-1.5 rounded-full shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <Link
                    href="/"
                    className={`text-xs sm:text-[13px] font-bold text-slate-600 hover:text-primary transition-colors ${
                      isBn ? "font-bangla" : "font-primary uppercase tracking-wider"
                    }`}
                  >
                    {t("হোম", "HOME")}
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5 text-primary" />
                  <span
                    className={`text-xs sm:text-[13px] font-extrabold text-primary ${
                      isBn ? "font-bangla" : "font-primary uppercase tracking-wider"
                    }`}
                  >
                    {t("আমাদের সম্পর্কে", "ABOUT US")}
                  </span>
                </div>

                {/* Main Modern Headline */}
                <div className="space-y-2.5">
                  <h1
                    className={`text-[30px] sm:text-[40px] lg:text-[46px] font-extrabold text-slate-900 leading-[1.18] tracking-tight m-0 ${
                      isBn ? "font-bangla" : "font-primary"
                    }`}
                  >
                    {t(
                      "নির্ভুল পরিকল্পনা ও আধুনিক নির্মাণে আপনার বিশ্বস্ত সহযোগী",
                      "Building Modern Infrastructure With Trust & Precision"
                    )}
                  </h1>
                  <div
                    className={`text-[15.5px] sm:text-[17px] font-medium text-slate-600 leading-relaxed max-w-2xl ${
                      isBn ? "font-bangla" : "font-secondary"
                    }`}
                  >
                    {t(
                      "দক্ষতা ও উদ্ভাবনের লক্ষ্যে আধুনিক নির্মাণ প্রযুক্তি, সরঞ্জাম, প্রকৌশল ডিজাইন এবং পেশাদার ই-জিপি টেন্ডার কনসালটেন্সি সেবায় আমরা দীর্ঘ ১১ বছর ধরে নিরলসভাবে কাজ করে যাচ্ছি।",
                      "Utilizing advanced construction tools, engineering design excellence, and trusted EGP tender consultancy for over 11 years with efficiency and innovation."
                    )}
                  </div>
                </div>

                {/* Dual Identity Highlight Badges */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-emerald-200/90 shadow-2xs text-xs sm:text-[13.5px] font-bold text-slate-800 ${
                      isBn ? "font-bangla" : "font-primary"
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      {t(
                        "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
                        "Building Technology & Consultant"
                      )}
                    </span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-emerald-200/90 shadow-2xs text-xs sm:text-[13.5px] font-bold text-slate-800 ${
                      isBn ? "font-bangla" : "font-primary"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {t(
                        "এস. আলম ইজিপি টেন্ডার কন্সালটেন্ট",
                        "S. Alom EGP Tender Consultant"
                      )}
                    </span>
                  </span>
                </div>

                {/* Quick Trust Highlights */}
                <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                  {[
                    t("১১+ বছরের অভিজ্ঞতা", "11+ Years Experience"),
                    t("বুয়েট ইঞ্জিনিয়ার দ্বারা সয়েল টেস্ট", "BUET Engineer Soil Testing"),
                    t("৯৯.৯৯% সফলতার হার", "99.99% Success Rate"),
                  ].map((item) => (
                    <div
                      key={item}
                      className={`inline-flex items-center gap-1.5 text-xs sm:text-[13.5px] font-bold text-emerald-800 ${
                        isBn ? "font-bangla" : "font-secondary"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                {/* Modern CTA Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/contact"
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-[#468c55] !text-white text-sm font-bold shadow-md shadow-emerald-600/20 transition-all duration-300 hover:-translate-y-0.5 ${
                      isBn ? "font-bangla" : "uppercase tracking-wide font-primary"
                    }`}
                  >
                    <span>{t("যোগাযোগ করুন", "Contact Us")}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/egp-notice"
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-slate-800 hover:text-primary text-sm font-bold shadow-2xs transition-all duration-300 hover:-translate-y-0.5 ${
                      isBn ? "font-bangla" : "uppercase tracking-wide font-primary"
                    }`}
                  >
                    <span>{t("ই-জিপি নোটিশ দেখুন", "Browse EGP Notices")}</span>
                    <ArrowUpRight className="w-4 h-4 text-primary" />
                  </Link>
                </div>
              </div>

              {/* Right Modern Layered Image Showcase */}
              <div className="lg:col-span-5">
                <div className="contact_theame relative">
                  <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] lg:aspect-[5/4] rounded-[26px] overflow-hidden shadow-2xl border-4 border-white bg-white">
                    <Image
                      src={AboutHeroImage}
                      alt="Building Technology & Consultant"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 45vw"
                      quality={82}
                      placeholder="blur"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />

                    {/* Floating Experience Badge Inside Image Frame */}
                    <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-white/95 backdrop-blur-md border border-emerald-200 rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <div className="text-base sm:text-lg font-extrabold text-slate-900 font-primary leading-none">
                          2015 – 2026
                        </div>
                        <div
                          className={`text-xs font-bold text-primary mt-1 ${
                            isBn ? "font-bangla" : ""
                          }`}
                        >
                          {t(
                            "১১ বছরের আস্থা ও সাফল্যের পথচলা",
                            "11 Years of Excellence & Trust"
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Modern Architectural About Hero End */}

      {/* Project Overview Start */}
      <div className="project_overview mt-[48px]">
        <div className="custom-container">
          <div className="count_container space-y-10">
            {/* Full-Width Counter Grid at Top (Ordered: Total EGP Clients, Total Design Clients, Total Projects, Success Rate) */}
            <div className="w-full">
              <div
                ref={counterStatsRef}
                className="stats grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 w-full"
              >
                {/* 1. Total EGP Clients = 1,200 */}
                <div className="stats_item counter_box1 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="1200"
                      data-format="indian"
                    >
                      0
                    </span>
                  </h2>
                  <p
                    className={`counter_title !text-[var(--text-2)] text-xs sm:text-sm font-semibold tracking-wider mt-1 ${
                      isBn ? "font-bangla" : "font-[var(--secondary-font)] uppercase"
                    }`}
                  >
                    {t("মোট ই-জিপি ক্লায়েন্ট", "Total EGP Clients")}
                  </p>
                </div>

                {/* 2. Total Design Clients = 800+ */}
                <div className="stats_item counter_box2 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="800"
                      data-format="plain"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)]">+</span>
                  </h2>
                  <p
                    className={`counter_title text-xs sm:text-sm font-semibold !text-[var(--text-2)] tracking-wider mt-1 ${
                      isBn ? "font-bangla" : "font-[var(--secondary-font)] uppercase"
                    }`}
                  >
                    {t("মোট ডিজাইন ক্লায়েন্ট", "Total Design Clients")}
                  </p>
                </div>

                {/* 3. Total Projects = 250+ */}
                <div className="stats_item counter_box3 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="250"
                      data-format="plain"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)]">+</span>
                  </h2>
                  <p
                    className={`counter_title text-xs sm:text-sm font-semibold !text-[var(--text-2)] tracking-wider mt-1 ${
                      isBn ? "font-bangla" : "font-[var(--secondary-font)] uppercase"
                    }`}
                  >
                    {t("মোট প্রজেক্ট", "Total Projects")}
                  </p>
                </div>

                {/* 4. Success Rate = 99.99% */}
                <div className="stats_item counter_box4 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="99.99"
                      data-format="decimal2"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)] percent text-[22px] sm:text-[28px] font-bold">
                      %
                    </span>
                  </h2>
                  <p
                    className={`counter_title text-xs sm:text-sm font-semibold !text-[var(--text-2)] tracking-wider mt-1 ${
                      isBn ? "font-bangla" : "font-[var(--secondary-font)] uppercase"
                    }`}
                  >
                    {t("সফলতার হার", "Success Rate")}
                  </p>
                </div>
              </div>
            </div>

            {/* Full-Width Overview Details Below Counter Grid */}
            <div className="w-full">
              <div
                className={`overview_details bg-white rounded-2xl border border-emerald-100/90 shadow-sm p-6 sm:p-8 ${
                  isBn ? "font-bangla" : ""
                }`}
              >
                <div className="heading_wrap">
                  <h2
                    className={`title text-[22px] sm:text-[26px] lg:text-[28px] font-bold text-[var(--text-1)] text-left leading-snug ${
                      isBn ? "font-bangla" : "font-primary uppercase"
                    }`}
                  >
                    {t(
                      "প্রতিটি প্রজেক্টে নিখুঁততা, গুণগত মান এবং শ্রেষ্ঠত্ব",
                      "Precision, Quality, and Excellence in Every Project"
                    )}
                  </h2>
                  <p
                    className={`paragraph text-[15.5px] sm:text-[16.5px] w-full leading-relaxed font-medium !text-left mt-3.5 !text-[var(--text-2)] ${
                      isBn ? "font-bangla" : "font-secondary"
                    }`}
                  >
                    {t(
                      "আমরা সয়েল টেস্ট, আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল ডিজাইন, ইন্টেরিয়র ডিজাইন, ডিজিটাল ল্যান্ড সার্ভে এবং ই-জিপি টেন্ডার কনসালটেন্সিসহ নির্মাণ খাতের সকল আধুনিক ও মানসম্মত সেবা প্রদানে বিশেষজ্ঞ। আমাদের অভিজ্ঞ ও দক্ষ টিম প্রতিটি প্রজেক্টে নিখুঁত পরিকল্পনা, সৃজনশীলতা এবং সর্বোচ্চ গুণগত মান নিশ্চিত করতে প্রতিশ্রুতিবদ্ধ। নির্মাণ ও টেন্ডার প্রক্রিয়ার প্রতিটি ধাপে আমরা আধুনিক সমাধান ও নির্ভরযোগ্য সেবা দিয়ে আপনার স্বপ্নকে বাস্তবে রূপ দিই।",
                      "We specialize in delivering top-tier construction services, including soil testing, architectural design, structural design, interior design, digital land surveys, and EGP tender consultancy. Our expert team is committed to ensuring the success of your projects with precision, creativity, and a focus on quality—transforming your vision into reality."
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-slate-100">
                  <div>
                    <h3
                      className={`sub_heading inline-block text-base sm:text-lg font-bold text-[var(--text-1)] border-b-4 border-[var(--primary-color)] pb-1 ${
                        isBn ? "font-bangla" : "font-primary uppercase"
                      }`}
                    >
                      {t("আমরা কারা", "WHO WE ARE")}
                    </h3>
                    <p
                      className={`paragraph text-[15px] sm:text-[16px] w-full leading-relaxed font-medium !text-left mt-3 !text-[var(--text-2)] ${
                        isBn ? "font-bangla" : "font-secondary"
                      }`}
                    >
                      {t(
                        "সততা, নির্ভরযোগ্যতা এবং কাজের উৎকর্ষতার ভিত্তিতে প্রতিষ্ঠিত বিটিসি (BTC) বর্তমানে নির্মাণ ও ই-জিপি কনসালটেন্সি খাতে একটি আস্থার নাম। আমাদের দক্ষ প্রকৌশলী ও পেশাদার টিম দীর্ঘ অভিজ্ঞতা ও আন্তরিকতার সাথে এমন মানসম্মত প্রজেক্ট ও সেবা প্রদান করে, যা সময়ের পরীক্ষায় উত্তীর্ণ হয়।",
                        "Founded on the principles of integrity, reliability, and excellence, BTC has grown into a trusted name in construction and EGP consultancy. Our skilled engineers and professionals bring together expertise and passion to deliver projects that stand the test of time."
                      )}
                    </p>
                  </div>
                  <div>
                    <h3
                      className={`sub_heading inline-block text-base sm:text-lg font-bold text-[var(--text-1)] border-b-4 border-[var(--primary-color)] pb-1 ${
                        isBn ? "font-bangla" : "font-primary uppercase"
                      }`}
                    >
                      {t("আমরা কী করি", "WHAT WE DO")}
                    </h3>
                    <p
                      className={`paragraph text-[15px] sm:text-[16px] w-full leading-relaxed font-medium !text-left mt-3 !text-[var(--text-2)] ${
                        isBn ? "font-bangla" : "font-secondary"
                      }`}
                    >
                      {t(
                        "আবাসিক ভবন থেকে শুরু করে বাণিজ্যিক কমপ্লেক্স, শিল্প প্রতিষ্ঠান এবং সকল সরকারি দপ্তরের ই-জিপি টেন্ডার ও লাইসেন্স সেবা—আমরা আপনার প্রয়োজন অনুযায়ী সম্পূর্ণ ও আধুনিক সমাধান প্রদান করি। নতুন নির্মাণ, ডিজাইন, সংস্কার কিংবা টেন্ডার সাবমিশন—প্রতিটি কাজ আমরা সর্বোচ্চ যত্ন ও নির্ভুলতার সাথে সম্পন্ন করি।",
                        "From residential homes to commercial buildings, industrial facilities, and government department EGP tender and licensing services, we deliver tailored construction and consultancy solutions executed to perfection."
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Project Overview End */}

      {/* Team Start (Directors + 3 Staff Team Cards) */}
      <div className="team py-20 mt-[80px] bg-[var(--shade-1)] text-center">
        <div className="custom-container">
          <div className="heading_wrap">
            <span
              className={`tag text-sm font-medium text-[var(--secondary-color)] bg-[var(--primary-color)] px-5 py-2 rounded-full ${
                isBn ? "font-bangla font-bold" : "font-primary uppercase"
              }`}
            >
              {t("আমাদের দক্ষ টিম", "OUR PROFESSIONALS")}
            </span>
            <h2
              className={`title text-[32px] sm:text-[38px] font-medium text-[var(--text-1)] pt-[20px] leading-tight ${
                isBn ? "font-bangla font-bold" : "font-primary uppercase"
              }`}
            >
              {t("আমাদের নেতৃত্ব ও টিম", "Meet Our Leadership")}
            </h2>
            <p
              className={`paragraph text-base max-w-[590px] leading-relaxed font-medium mx-auto mt-6 text-[var(--text-2)] ${
                isBn ? "font-bangla" : "font-[var(--secondary-font)]"
              }`}
            >
              {t(
                "আমাদের অভিজ্ঞ ও নিবেদিতপ্রাণ টিম প্রতিটি ধাপে দক্ষতা, সততা ও আস্থার সাথে মানসম্মত সেবা প্রদান করে।",
                "Our skilled team combines expertise and passion to deliver exceptional results, building trust and lasting relationships every step of the way."
              )}
            </p>
          </div>

          {/* Row 1: Directors */}
          <div className="row grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 mt-10 max-w-[800px] mx-auto">
            <div className="team_card_wrapper group">
              <div className="card_img relative aspect-square rounded-2xl overflow-hidden shadow-lg bg-white">
                <Image
                  src={ShahAlomImage}
                  alt="Engr. Md. Shah Alom (Abir)"
                  fill
                  sizes="(max-width: 768px) 100vw, 384px"
                  quality={82}
                  placeholder="blur"
                  className="object-cover object-top transition-transform duration-500 ease-in-out group-hover:scale-[1.05] group-hover:rotate-1"
                />
                <div className="social absolute bottom-[-60px] left-1/2 transform -translate-x-1/2 flex items-center gap-2 transition-all duration-500 ease-in-out group-hover:bottom-5 z-20">
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-facebook-f z-30 relative"></i>
                  </a>
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-instagram z-30 relative"></i>
                  </a>
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-x-twitter z-30 relative"></i>
                  </a>
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-linkedin-in z-30 relative"></i>
                  </a>
                </div>
              </div>
              <div className="details mt-4">
                <h3 className="name text-[24px] sm:text-[26px] font-medium font-primary text-[var(--text-1)] text-center uppercase">
                  Engr. Md. Shah Alom (Abir)
                </h3>
                <h4 className="profession text-[17px] sm:text-[18px] font-semibold text-[var(--primary-color)] text-center mt-1 uppercase">
                  Managing Director
                </h4>
              </div>
            </div>

            <div className="team_card_wrapper group">
              <div className="card_img relative aspect-square rounded-2xl overflow-hidden shadow-lg bg-white">
                <Image
                  src={ImranHasanImage}
                  alt="MD. Imran Hasan"
                  fill
                  sizes="(max-width: 768px) 100vw, 384px"
                  quality={82}
                  placeholder="blur"
                  className="object-cover object-top transition-transform duration-500 ease-in-out group-hover:scale-[1.05] group-hover:rotate-1"
                />
                <div className="social absolute bottom-[-60px] left-1/2 transform -translate-x-1/2 flex items-center gap-2 transition-all duration-500 ease-in-out group-hover:bottom-5 z-20">
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-facebook-f z-30 relative"></i>
                  </a>
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-instagram z-30 relative"></i>
                  </a>
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-x-twitter z-30 relative"></i>
                  </a>
                  <a
                    href=""
                    onClick={(e) => e.preventDefault()}
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-linkedin-in z-30 relative"></i>
                  </a>
                </div>
              </div>
              <div className="details mt-4">
                <h3 className="name text-[24px] sm:text-[26px] font-medium font-primary text-[var(--text-1)] text-center uppercase">
                  MD. Imran Hasan
                </h3>
                <h4 className="profession text-[17px] sm:text-[18px] font-semibold text-[var(--primary-color)] text-center mt-1 uppercase">
                  Executive Director
                </h4>
              </div>
            </div>
          </div>

          {/* Row 2: 3 Team Member Cards (RUBEL KHAN, MD. RASHEDUJJAMAN, MD SAZZAD HOSSAIN) */}
          <div className="row grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-10 max-w-[1100px] mx-auto">
            {staffTeamMembers.map((member) => (
              <div key={member.name} className="team_card_wrapper group">
                <div className="card_img relative aspect-square rounded-2xl overflow-hidden shadow-lg bg-white">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 350px"
                    quality={82}
                    placeholder="blur"
                    className="object-cover object-top transition-transform duration-500 ease-in-out group-hover:scale-[1.05] group-hover:rotate-1"
                  />
                  {/* Social Icons with blank links */}
                  <div className="social absolute bottom-[-60px] left-1/2 transform -translate-x-1/2 flex items-center gap-2 transition-all duration-500 ease-in-out group-hover:bottom-5 z-20">
                    <a
                      href=""
                      onClick={(e) => e.preventDefault()}
                      aria-label="Facebook"
                      className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                    >
                      <i className="fa-brands fa-facebook-f z-30 relative"></i>
                    </a>
                    <a
                      href=""
                      onClick={(e) => e.preventDefault()}
                      aria-label="Instagram"
                      className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                    >
                      <i className="fa-brands fa-instagram z-30 relative"></i>
                    </a>
                    <a
                      href=""
                      onClick={(e) => e.preventDefault()}
                      aria-label="Twitter"
                      className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                    >
                      <i className="fa-brands fa-x-twitter z-30 relative"></i>
                    </a>
                    <a
                      href=""
                      onClick={(e) => e.preventDefault()}
                      aria-label="LinkedIn"
                      className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                    >
                      <i className="fa-brands fa-linkedin-in z-30 relative"></i>
                    </a>
                  </div>
                </div>
                <div className="details mt-4">
                  <h3 className="name text-[22px] sm:text-[24px] font-medium font-primary text-[var(--text-1)] text-center uppercase">
                    {member.name}
                  </h3>
                  <h4 className="profession text-[15px] sm:text-[16px] font-semibold text-[var(--primary-color)] text-center mt-1 uppercase">
                    {member.role}
                  </h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Team End */}

      {/* Our Gallery Start */}
      <div className="our_gallery pt-[80px]">
        <div className="custom-container">
          <div className="flex flex-col lg:flex-row gap-[20px]">
            <div className="w-full lg:w-2/3 flex flex-col gap-[20px] items-stretch">
              <div className="heading_wrap mb-[40px]">
                <span
                  className={`tag text-base font-medium text-[var(--secondary-color)] bg-[var(--primary-color)] py-[5px] px-[20px] rounded-[30px] ${
                    isBn ? "font-bangla font-bold" : "font-primary uppercase"
                  }`}
                >
                  {t("আমাদের গ্যালারি", "OUR GALLERY")}
                </span>
                <h2
                  className={`title text-[30px] sm:text-[38px] font-medium max-w-[85%] text-[var(--text-1)] pt-[20px] m-0 leading-tight ${
                    isBn ? "font-bangla font-bold" : "font-primary uppercase"
                  }`}
                >
                  {t(
                    "ছবিতে আমাদের পথচলা ও কাজের নিখুঁত শিল্পকর্ম",
                    "Our Journey in Pictures, Showcasing Our Craftsmanship"
                  )}
                </h2>
              </div>
              <div className="flex flex-col lg:flex-row gap-[20px]">
                <div className="w-full lg:w-1/2">
                  <div className="group1 w-full rounded-[24px] overflow-hidden transition-all duration-500 aspect-square relative">
                    <Image
                      src={GalleryImage1}
                      alt="Gallery 1"
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      quality={80}
                      placeholder="blur"
                      className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                    />
                  </div>
                </div>
                <div className="w-full lg:w-1/2">
                  <div className="group1 w-full rounded-[24px] overflow-hidden transition-all duration-500 aspect-square relative">
                    <Image
                      src={GalleryImage2}
                      alt="Gallery 2"
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      quality={80}
                      placeholder="blur"
                      className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full lg:w-1/3 flex items-stretch">
              <div className="flex gap-[20px] flex-col w-full">
                <div className="group2 w-full h-1/2 rounded-[24px] overflow-hidden transition-all duration-500 relative min-h-[300px]">
                  <Image
                    src={GalleryImage3}
                    alt="Gallery 3"
                    fill
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    quality={80}
                    placeholder="blur"
                    className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                  />
                </div>
                <div className="group2 w-full h-1/2 rounded-[24px] overflow-hidden transition-all duration-500 relative min-h-[300px]">
                  <Image
                    src={GalleryImage4}
                    alt="Gallery 4"
                    fill
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    quality={80}
                    placeholder="blur"
                    className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Our Gallery End */}
    </div>
  );
};

export default AboutPage;
