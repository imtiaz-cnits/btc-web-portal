"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useMarquee } from "@/lib/hooks/use-gsap";
import {
  Megaphone,
  Sparkles,
  ArrowUpRight,
  PhoneCall,
  Mail,
  Globe,
  ChevronDown,
  Check,
} from "lucide-react";
import { LIVE_TOPBAR_NOTICES, type TopbarLiveNotice } from "@/lib/liveNoticeItems";
import { useLanguage } from "@/lib/LanguageContext";

// Assets
import Logo from "@/assets/icon/Logo.svg";

interface NavbarProps {
  initialNotices?: TopbarLiveNotice[];
}

const Navbar: React.FC<NavbarProps> = ({ initialNotices = [] }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isFixed, setIsFixed] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { lang, isBn, setLang, t } = useLanguage();

  const sourceNotices = useMemo(
    () => (initialNotices.length > 0 ? initialNotices : LIVE_TOPBAR_NOTICES),
    [initialNotices]
  );

  // Localized live notices so marquee updates cleanly when language switches
  const notices = useMemo(
    () =>
      sourceNotices.map((item) => ({
        id: `${item.id}-${lang}`,
        title: isBn ? item.title : item.titleEn || item.title,
        link: item.link,
      })),
    [sourceNotices, isBn, lang]
  );

  // Close language dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        langDropdownRef.current &&
        !langDropdownRef.current.contains(e.target as Node)
      ) {
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Handle scroll to toggle fixed class and active section
  useEffect(() => {
    const handleScroll = () => {
      setIsFixed(window.scrollY > 100);

      if (pathname === "/") {
        const sections = ["home", "services", "projects"];
        const scrollPos = window.scrollY + 100;

        let currentSection = "home";

        if (window.scrollY < 200) {
          setActiveSection("home");
          return;
        }

        for (const section of sections) {
          const element = document.getElementById(section);
          if (element) {
            const top = element.offsetTop;
            const height = element.offsetHeight;
            if (scrollPos >= top && scrollPos < top + height) {
              currentSection = section;
            }
          }
        }
        setActiveSection(currentSection);
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  // Intersection Observer for active section highlighting
  useEffect(() => {
    if (pathname !== "/") return;

    const options = {
      root: null,
      rootMargin: "-20% 0px -60% 0px",
      threshold: 0,
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    }, options);

    ["services", "projects"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    const heroObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setActiveSection("home");
      },
      { threshold: 0.1 }
    );

    const hero = document.querySelector(".hero");
    if (hero) heroObserver.observe(hero);

    return () => {
      observer.disconnect();
      heroObserver.disconnect();
    };
  }, [pathname]);

  // Use marquee animation hook
  const { marqueeRef, handleMouseEnter, handleMouseLeave } = useMarquee(
    50,
    notices
  );

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  const isLinkActive = (path: string, sectionId?: string) => {
    if (pathname !== "/") return pathname === path;
    if (sectionId) return activeSection === sectionId;
    return activeSection === "home" && path === "/";
  };

  return (
    <div className="relative z-30">
      {/* Top Notice Board - Deep #FAC410 Rich Golden Modern Infinity Slider */}
      <div className="top_notice_board relative overflow-hidden bg-gradient-to-r from-[#eab308] via-[#FAC410] to-[#f59e0b] border-b border-[#b45309]/45 shadow-[0_4px_16px_rgba(217,119,6,0.28)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-200/50 via-white/80 to-amber-200/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 left-1/4 w-64 h-20 rounded-full bg-yellow-200/35 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 right-1/4 w-64 h-20 rounded-full bg-amber-600/20 blur-2xl"
        />

        <div className="relative flex items-center py-[6px]">
          {/* Left Pinned Live Update Badge (Mobile: Icons only, Desktop: Icons + text) */}
          <div className="relative z-20 flex-shrink-0 pl-2 sm:pl-4 pr-2.5 sm:pr-5 bg-gradient-to-r from-[#eab308] via-[#eab308]/95 to-transparent flex items-center">
            <div
              title={t("লাইভ নোটিশ", "Live Notice")}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-full bg-gradient-to-r from-[#1c1917] via-[#292524] to-[#1c1917] border border-[#fde047]/80 shadow-[0_2px_10px_rgba(28,25,23,0.32)]"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FAC410] opacity-85"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FAC410]"></span>
              </span>
              <Megaphone className="w-3.5 h-3.5 text-[#FAC410] animate-pulse" />
              <span
                className={`hidden sm:inline white-text-important text-[12px] font-bold tracking-wider whitespace-nowrap ${
                  isBn ? "font-bangla" : "uppercase"
                }`}
              >
                {t("লাইভ নোটিশ", "Live Notice")}
              </span>
            </div>
          </div>

          {/* Scrolling Marquee Track */}
          <div className="text_marquee relative flex-1 flex items-center overflow-hidden">
            {notices.length === 0 ? (
              <span className="text-[#1c1917] text-[15px] font-bold !font-bangla inline-block mx-auto">
                {t("কোনো নোটিশ পাওয়া যায়নি।", "No notices available.")}
              </span>
            ) : (
              <div
                className="text_single relative flex items-center whitespace-nowrap p-0 m-0 will-change-transform"
                ref={marqueeRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                {notices.map((notice) => (
                  <Link
                    key={notice.id}
                    href={notice.link}
                    className={`js_text group inline-flex items-center gap-2.5 mr-[18px] px-3.5 py-[3.5px] rounded-full bg-white/92 hover:bg-white border border-[#92400e]/25 hover:border-[#78350f] shadow-[0_2px_8px_rgba(120,53,15,0.16)] !text-[#1c1917] hover:!text-[#78350f] text-[14.5px] sm:text-[15.5px] font-semibold whitespace-nowrap transition-all duration-300 ${
                      isBn ? "!font-bangla" : "font-secondary"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#d97706] flex-shrink-0 group-hover:rotate-12 transition-transform duration-300" />
                    <span className="text-[#1c1917] group-hover:text-[#78350f] leading-snug">
                      {notice.title}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#b45309] flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Soft Edge Fade Mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 sm:w-16 bg-gradient-to-l from-[#f59e0b] via-[#f59e0b]/85 to-transparent z-20"
          />
        </div>
      </div>

      {/* Top Bar - Modern Colorful Contact Bar */}
      <div className="topbar hidden lg:block bg-gradient-to-r from-[#e8fbf1] via-[#f1f9ff] to-[#fef9e7] border-b border-emerald-200/75 shadow-[0_2px_10px_rgba(16,185,129,0.06)]">
        <div className="custom-container mx-auto">
          <div className="flex justify-between items-center py-2 gap-4">
            {/* Left Phone Contacts */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-emerald-200/80 shadow-xs hover:border-emerald-400/80 transition-all duration-300">
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs">
                  <PhoneCall className="w-3.5 h-3.5" />
                </span>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold font-secondary text-slate-800">
                  <a
                    href="tel:01711805086"
                    className="hover:text-emerald-700 transition-colors"
                  >
                    01711-805086{" "}
                    <span className="text-emerald-700 font-bold">
                      {t("(শাহ আলম)", "(Shah Alom)")}
                    </span>
                  </a>
                  <span className="text-slate-300">|</span>
                  <a
                    href="tel:01711010929"
                    className="hover:text-emerald-700 transition-colors"
                  >
                    01711-010929{" "}
                    <span className="text-sky-700 font-bold">
                      {t("(ইমরান)", "(Imran)")}
                    </span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right Social & Email Actions */}
            <div className="flex items-center gap-2.5">
              <a
                href="https://wa.me/8801972805086"
                target="_blank"
                rel="noopener noreferrer"
                title="WhatsApp Office: 01972-805086"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25D366]/12 hover:bg-[#25D366] border border-[#25D366]/35 text-[#128C7E] hover:!text-white text-[13.5px] font-bold transition-all duration-300 shadow-xs group"
              >
                <i className="fa-brands fa-whatsapp text-[16px] text-[#25D366] group-hover:text-white transition-colors"></i>
                <span className="group-hover:text-white transition-colors">
                  01972-805086
                </span>
              </a>

              <a
                href="https://www.facebook.com/egpbtc"
                target="_blank"
                rel="noopener noreferrer"
                title="Visit BTC Facebook Page"
                className="w-8 h-8 rounded-full bg-[#1877F2]/12 hover:bg-[#1877F2] border border-[#1877F2]/30 text-[#1877F2] hover:!text-white flex items-center justify-center transition-all duration-300 shadow-xs group"
              >
                <i className="fa-brands fa-facebook-f text-[14px] text-[#1877F2] group-hover:text-white transition-colors"></i>
              </a>

              <a
                href="mailto:info@egpbtc.com"
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 hover:bg-amber-50 border border-amber-300/70 hover:border-amber-400 shadow-xs transition-all duration-300 group"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FAC410] to-amber-500 text-slate-900 flex items-center justify-center shadow-xs">
                  <Mail className="w-3.5 h-3.5" />
                </span>
                <span className="text-slate-800 group-hover:text-amber-800 text-[14px] font-semibold font-secondary transition-colors">
                  info@egpbtc.com
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Navbar */}
      <nav
        className={`w-full z-[50] transition-all duration-300 ${
          isFixed
            ? "fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md shadow-lg py-1 border-b border-slate-100"
            : "relative pt-2"
        }`}
      >
        <div className="custom-container">
          <div
            className={`w-full bg-shade-1 rounded-xl border border-primary transition-all duration-300 ${
              isFixed ? "!border-none !rounded-none !bg-transparent" : "mt-2 lg:mt-0"
            }`}
          >
            <div className="flex justify-between h-[80px] items-center px-3 gap-2">
              <Link
                href="/"
                className="text-2xl font-extrabold flex items-center shrink-0"
              >
                <Image
                  src={Logo}
                  alt="BTC Logo"
                  width={180}
                  height={60}
                  priority
                  className="object-contain"
                />
              </Link>

              <div
                className={`hidden lg:flex items-center gap-1.5 xl:gap-2 p-1.5 rounded-xl bg-white/85 backdrop-blur-sm border border-emerald-200/85 shadow-xs ${
                  isBn ? "font-bangla" : ""
                }`}
              >
                <Link
                  href="/"
                  className={`nav-box-btn inline-flex items-center justify-center px-3.5 xl:px-4 py-1.5 rounded-lg border text-[13.5px] xl:text-[14px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 ${
                    isLinkActive("/", "home")
                      ? "active bg-primary border-primary shadow-sm shadow-emerald-600/25"
                      : "bg-emerald-50/45 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70 hover:shadow-xs hover:-translate-y-[1px]"
                  }`}
                >
                  {t("হোম", "HOME")}
                </Link>
                <Link
                  href="/egp-notice"
                  className={`nav-box-btn inline-flex items-center justify-center px-3.5 xl:px-4 py-1.5 rounded-lg border text-[13.5px] xl:text-[14px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 ${
                    pathname.includes("notice")
                      ? "active bg-primary border-primary shadow-sm shadow-emerald-600/25"
                      : "bg-emerald-50/45 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70 hover:shadow-xs hover:-translate-y-[1px]"
                  }`}
                >
                  {t("ইজিপি নোটিশ", "EGP NOTICE")}
                </Link>
                <Link
                  href="/#services"
                  className={`nav-box-btn inline-flex items-center justify-center px-3.5 xl:px-4 py-1.5 rounded-lg border text-[13.5px] xl:text-[14px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 ${
                    isLinkActive("/#services", "services")
                      ? "active bg-primary border-primary shadow-sm shadow-emerald-600/25"
                      : "bg-emerald-50/45 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70 hover:shadow-xs hover:-translate-y-[1px]"
                  }`}
                >
                  {t("সেবাসমূহ", "SERVICES")}
                </Link>
                <Link
                  href="/#projects"
                  className={`nav-box-btn inline-flex items-center justify-center px-3.5 xl:px-4 py-1.5 rounded-lg border text-[13.5px] xl:text-[14px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 ${
                    isLinkActive("/#projects", "projects")
                      ? "active bg-primary border-primary shadow-sm shadow-emerald-600/25"
                      : "bg-emerald-50/45 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70 hover:shadow-xs hover:-translate-y-[1px]"
                  }`}
                >
                  {t("প্রজেক্ট", "PROJECTS")}
                </Link>
                <Link
                  href="/about"
                  className={`nav-box-btn inline-flex items-center justify-center px-3.5 xl:px-4 py-1.5 rounded-lg border text-[13.5px] xl:text-[14px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 ${
                    isLinkActive("/about")
                      ? "active bg-primary border-primary shadow-sm shadow-emerald-600/25"
                      : "bg-emerald-50/45 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70 hover:shadow-xs hover:-translate-y-[1px]"
                  }`}
                >
                  {t("আমাদের সম্পর্কে", "ABOUT US")}
                </Link>
              </div>

              {/* Right Controls: Language Dropdown Switcher (Left of Contact Us) + Contact Us */}
              <div className="hidden lg:flex items-center gap-2.5 shrink-0">
                {/* Language Toggle Dropdown Switcher */}
                <div className="relative" ref={langDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsLangDropdownOpen((prev) => !prev)}
                    aria-label="Switch Language"
                    aria-expanded={isLangDropdownOpen}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-emerald-50 border border-primary/50 hover:border-primary text-slate-800 text-[13.5px] font-bold shadow-xs transition-all duration-200 cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-primary shrink-0" />
                    <span className={isBn ? "font-bangla" : "font-primary"}>
                      {isBn ? "বাংলা" : "English"}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                        isLangDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isLangDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-40 rounded-xl bg-white border border-emerald-200 shadow-xl py-1.5 z-[60] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => {
                          setLang("bn");
                          setIsLangDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-[13.5px] font-bold font-bangla transition-colors cursor-pointer border-0 ${
                          isBn
                            ? "bg-emerald-50 text-primary"
                            : "bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                            বাং
                          </span>
                          <span>বাংলা</span>
                        </span>
                        {isBn && <Check className="w-4 h-4 text-primary" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setLang("en");
                          setIsLangDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-[13.5px] font-bold font-primary transition-colors cursor-pointer border-0 ${
                          !isBn
                            ? "bg-emerald-50 text-primary"
                            : "bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-extrabold">
                            EN
                          </span>
                          <span>English</span>
                        </span>
                        {!isBn && <Check className="w-4 h-4 text-primary" />}
                      </button>
                    </div>
                  )}
                </div>

                {/* Contact Us Button */}
                <Link
                  href="/contact"
                  className={`contact_btn cursor-pointer relative inline-flex items-center justify-center px-6 xl:px-7 py-2.5 overflow-hidden tracking-tighter text-white bg-primary rounded-tl-lg rounded-tr-lg rounded-bl-0 rounded-br-lg group transition-all duration-300 ${
                    pathname === "/contact"
                      ? "ring-2 ring-primary ring-offset-2"
                      : ""
                  }`}
                >
                  <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-text-1 group-hover:h-full"></span>
                  <span
                    className={`relative text-[15px] font-semibold text-white group-hover:text-white transition-colors duration-300 ${
                      isBn ? "font-bangla" : "uppercase"
                    }`}
                  >
                    {t("যোগাযোগ করুন", "Contact Us")}
                  </span>
                </Link>
              </div>

              {/* Mobile Controls: Compact Language Toggle + Hamburger */}
              <div className="lg:hidden flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLang(isBn ? "en" : "bn")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-primary/50 text-slate-800 text-xs font-bold shadow-xs cursor-pointer"
                  aria-label="Toggle Language"
                >
                  <Globe className="w-3.5 h-3.5 text-primary" />
                  <span className={isBn ? "font-bangla" : "font-primary"}>
                    {isBn ? "বাংলা" : "EN"}
                  </span>
                </button>
                <button onClick={toggleMobileMenu} className="text-primary">
                  <svg
                    width="40"
                    height="40"
                    viewBox="0 0 44 44"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M5.5 22H38.5M5.5 11H38.5M5.5 33H27.5"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    ></path>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div
        className={`fixed overflow-auto top-0 left-0 h-full w-64 bg-white shadow-lg transform ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out z-[52] lg:hidden`}
      >
        <div className="flex justify-between items-center px-3 py-3 border-b">
          <Link href="/" className="text-xl font-bold flex items-center">
            <Image
              src={Logo}
              alt="BTC Logo"
              width={100}
              height={40}
              className="object-contain"
            />
          </Link>
          <button onClick={toggleMobileMenu} className="text-text-1">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Mobile Language Switcher inside Drawer */}
        <div className="px-3 pt-3 pb-2 border-b border-slate-100">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`py-1.5 rounded-lg text-xs font-bold font-bangla transition cursor-pointer border-0 ${
                isBn
                  ? "bg-primary text-white shadow-xs"
                  : "bg-transparent text-slate-600"
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`py-1.5 rounded-lg text-xs font-bold font-primary transition cursor-pointer border-0 ${
                !isBn
                  ? "bg-primary text-white shadow-xs"
                  : "bg-transparent text-slate-600"
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className={`px-3 py-2.5 space-y-2 ${isBn ? "font-bangla" : ""}`}>
          <Link
            href="/"
            className={`nav-box-btn block px-3.5 py-2 rounded-lg border font-bold text-sm transition-all duration-200 ${
              isLinkActive("/", "home")
                ? "active bg-primary border-primary shadow-xs"
                : "bg-emerald-50/40 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70"
            }`}
            onClick={toggleMobileMenu}
          >
            {t("হোম", "HOME")}
          </Link>
          <Link
            href="/egp-notice"
            className={`nav-box-btn block px-3.5 py-2 rounded-lg border font-bold text-sm transition-all duration-200 ${
              pathname.includes("notice")
                ? "active bg-primary border-primary shadow-xs"
                : "bg-emerald-50/40 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70"
            }`}
            onClick={toggleMobileMenu}
          >
            {t("ইজিপি নোটিশ", "EGP NOTICE")}
          </Link>
          <Link
            href="/#services"
            className={`nav-box-btn block px-3.5 py-2 rounded-lg border font-bold text-sm transition-all duration-200 ${
              isLinkActive("/#services", "services")
                ? "active bg-primary border-primary shadow-xs"
                : "bg-emerald-50/40 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70"
            }`}
            onClick={toggleMobileMenu}
          >
            {t("সেবাসমূহ", "SERVICES")}
          </Link>
          <Link
            href="/#projects"
            className={`nav-box-btn block px-3.5 py-2 rounded-lg border font-bold text-sm transition-all duration-200 ${
              isLinkActive("/#projects", "projects")
                ? "active bg-primary border-primary shadow-xs"
                : "bg-emerald-50/40 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70"
            }`}
            onClick={toggleMobileMenu}
          >
            {t("প্রজেক্ট", "PROJECTS")}
          </Link>
          <Link
            href="/about"
            className={`nav-box-btn block px-3.5 py-2 rounded-lg border font-bold text-sm transition-all duration-200 ${
              isLinkActive("/about")
                ? "active bg-primary border-primary shadow-xs"
                : "bg-emerald-50/40 border-emerald-200/75 hover:bg-emerald-50 hover:border-primary/70"
            }`}
            onClick={toggleMobileMenu}
          >
            {t("আমাদের সম্পর্কে", "ABOUT US")}
          </Link>
        </div>

        <div className="px-3 py-2">
          <div className="border-t border-t-ac-1"></div>
          <div className="flex items-center gap-6 my-5">
            <a
              href="https://www.facebook.com/egpbtc"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition duration-400"
            >
              <i className="fa-brands fa-facebook-f text-text-1 text-xl hover:text-primary transition duration-400"></i>
            </a>
            <a
              href="https://wa.me/8801972805086"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition duration-400"
            >
              <i className="fa-brands fa-whatsapp text-[#25D366] text-xl"></i>
            </a>
          </div>
          <div className="block lg:hidden">
            <Link
              href="/contact"
              className="w-full cursor-pointer relative inline-flex items-center justify-center px-8 py-2.5 overflow-hidden tracking-tighter text-white bg-primary rounded-tl-lg rounded-tr-lg rounded-bl-0 rounded-br-lg group"
              onClick={toggleMobileMenu}
            >
              <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-text-1 group-hover:h-full"></span>
              <span
                className={`relative text-base font-semibold ${
                  isBn ? "font-bangla" : "uppercase"
                }`}
              >
                {t("যোগাযোগ করুন", "Contact Us")}
              </span>
            </Link>
          </div>
        </div>
      </div>
      {isMobileMenuOpen && (
        <div
          className="fixed top-0 left-0 w-full h-full bg-black/30 z-[51]"
          onClick={toggleMobileMenu}
        ></div>
      )}
    </div>
  );
};

export default Navbar;
