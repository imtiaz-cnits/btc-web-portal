"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useMarquee } from "@/lib/hooks/use-gsap";
import { Megaphone, Sparkles, ArrowUpRight, PhoneCall, Mail } from "lucide-react";

// Assets
import Logo from "@/assets/icon/Logo.svg";

interface Notice {
  id: string;
  title: string;
  link: string;
}

interface NavbarProps {
  initialNotices?: Notice[];
}

const Navbar: React.FC<NavbarProps> = ({ initialNotices = [] }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [isFixed, setIsFixed] = useState(false);
  const pathname = usePathname();

  // Default Bangla Notices
  const [notices] = useState<Notice[]>(
    initialNotices.length > 0
      ? initialNotices
      : [
        {
          id: "1",
          title:
            "বিটিসি ওয়েব পোর্টালে আপনাকে স্বাগতম - আমাদের নতুন ই-টেন্ডার সুবিধা গ্রহণ করুন।",
          link: "/egp-notice",
        },
        {
          id: "2",
          title:
            "নতুন কনস্ট্রাকশন প্রজেক্টের টেন্ডার নোটিশ প্রকাশিত হয়েছে - বিস্তারিত জানতে ক্লিক করুন।",
          link: "/egp-notice",
        },
        {
          id: "3",
          title:
            "বিটিসি এর মাধ্যমে আপনার প্রজেক্টের সঠিক পরিকল্পনা এবং বাস্তবায়ন নিশ্চিত করুন।",
          link: "/about",
        },
      ],
  );

  // Handle scroll to toggle fixed class and active section
  useEffect(() => {
    const handleScroll = () => {
      // Fixed Navbar logic
      setIsFixed(window.scrollY > 100);

      // Active section logic (only on home page)
      if (pathname === "/") {
        const sections = ["home", "services", "projects"];
        const scrollPos = window.scrollY + 100; // Offset for navbar height

        let currentSection = "home";

        // Special check for Home top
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
    // Initial call
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  // Intersection Observer for more precise triggering (beshi percent ashle active)
  useEffect(() => {
    if (pathname !== "/") return;

    const options = {
      root: null,
      rootMargin: "-20% 0px -60% 0px", // Trigger when section is in the upper-middle of viewport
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

    // Special case for hero/top
    const heroObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setActiveSection("home");
      },
      { threshold: 0.1 },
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
    notices,
  );

  // Toggle mobile menu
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
        {/* Subtle top golden shimmer accent */}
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
          {/* Left Pinned Live Update Badge (Mobile: Icons only, Desktop: Icons + Live Notice text) */}
          <div className="relative z-20 flex-shrink-0 pl-2 sm:pl-4 pr-2.5 sm:pr-5 bg-gradient-to-r from-[#eab308] via-[#eab308]/95 to-transparent flex items-center">
            <div
              title="Live Notice"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-full bg-gradient-to-r from-[#1c1917] via-[#292524] to-[#1c1917] border border-[#fde047]/80 shadow-[0_2px_10px_rgba(28,25,23,0.32)]"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FAC410] opacity-85"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FAC410]"></span>
              </span>
              <Megaphone className="w-3.5 h-3.5 text-[#FAC410] animate-pulse" />
              <span className="hidden sm:inline white-text-important text-[12px] font-bold uppercase tracking-wider whitespace-nowrap">
                Live Notice
              </span>
            </div>
          </div>

          {/* Scrolling Marquee Track */}
          <div className="text_marquee relative flex-1 flex items-center overflow-hidden">
            {notices.length === 0 ? (
              <span className="text-[#1c1917] text-[15px] font-bold !font-bangla inline-block mx-auto">
                No notices available.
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
                    className="js_text group inline-flex items-center gap-2.5 mr-[18px] px-3.5 py-[3.5px] rounded-full bg-white/92 hover:bg-white border border-[#92400e]/25 hover:border-[#78350f] shadow-[0_2px_8px_rgba(120,53,15,0.16)] !text-[#1c1917] hover:!text-[#78350f] text-[14.5px] sm:text-[15.5px] font-semibold !font-bangla whitespace-nowrap transition-all duration-300"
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
                    01711-805086 <span className="text-emerald-700 font-bold">(Shah Alom)</span>
                  </a>
                  <span className="text-slate-300">|</span>
                  <a
                    href="tel:01711010929"
                    className="hover:text-emerald-700 transition-colors"
                  >
                    01711-010929 <span className="text-sky-700 font-bold">(Imran)</span>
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
                <span className="group-hover:text-white transition-colors">01972-805086</span>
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
        className={`w-full z-[50] transition-all duration-300 ${isFixed
          ? "fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md shadow-lg py-1 border-b border-slate-100"
          : "relative pt-2"
          }`}
      >
        <div className="custom-container">
          <div
            className={`w-full bg-shade-1 rounded-xl border border-primary transition-all duration-300 ${isFixed ? "!border-none !rounded-none !bg-transparent" : "mt-2 lg:mt-0"
              }`}
          >
            <div className="flex justify-between h-[80px] items-center px-3">
              <Link
                href="/"
                className="text-2xl font-extrabold flex items-center"
              >
                <Image
                  src={Logo}
                  alt="BTC Logo"
                  width={180}
                  height={60}
                  className="object-contain"
                />
              </Link>
              <div className="hidden lg:flex space-x-6 items-center">
                <Link
                  href="/"
                  className={`nav-link-item transition duration-400 font-medium ${isLinkActive("/", "home") ? "active" : ""
                    }`}
                >
                  HOME
                </Link>
                <Link
                  href="/#services"
                  className={`nav-link-item transition duration-400 font-medium ${isLinkActive("/#services", "services") ? "active" : ""
                    }`}
                >
                  SERVICES
                </Link>
                <Link
                  href="/#projects"
                  className={`nav-link-item transition duration-400 font-medium ${isLinkActive("/#projects", "projects") ? "active" : ""
                    }`}
                >
                  PROJECTS
                </Link>
                <Link
                  href="/egp-notice"
                  className={`nav-link-item transition duration-400 font-medium ${pathname.includes("notice") ? "active" : ""
                    }`}
                >
                  NOTICES
                </Link>
                <Link
                  href="/about"
                  className={`nav-link-item transition duration-400 font-medium ${isLinkActive("/about") ? "active" : ""
                    }`}
                >
                  ABOUT US
                </Link>
              </div>
              <div className="hidden lg:block">
                <Link
                  href="/contact"
                  className={`contact_btn cursor-pointer relative inline-flex items-center justify-center px-8 py-2.5 overflow-hidden tracking-tighter text-white bg-primary rounded-tl-lg rounded-tr-lg rounded-bl-0 rounded-br-lg group transition-all duration-300 ${pathname === "/contact"
                    ? "ring-2 ring-primary ring-offset-2"
                    : ""
                    }`}
                >
                  <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-text-1 group-hover:h-full"></span>
                  <span className="relative text-base font-semibold text-white group-hover:text-white transition-colors duration-300 uppercase">
                    Contact Us
                  </span>
                </Link>
              </div>
              <div className="lg:hidden">
                <button onClick={toggleMobileMenu} className="text-primary">
                  <svg
                    width="44"
                    height="44"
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
        className={`fixed overflow-auto top-0 left-0 h-full w-64 bg-white shadow-lg transform ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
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
        <div className="px-3 py-2 space-y-1">
          <Link
            href="/"
            className={`block px-3 py-2 rounded-lg transition-all duration-300 ${isLinkActive("/", "home")
              ? "text-primary bg-shade-1"
              : "text-text-1 hover:text-primary hover:bg-shade-1"
              }`}
            onClick={toggleMobileMenu}
          >
            HOME
          </Link>
          <Link
            href="/#services"
            className={`block px-3 py-2 rounded-lg transition-all duration-300 ${isLinkActive("/#services", "services")
              ? "text-primary bg-shade-1"
              : "text-text-1 hover:text-primary hover:bg-shade-1"
              }`}
            onClick={toggleMobileMenu}
          >
            SERVICES
          </Link>
          <Link
            href="/#projects"
            className={`block px-3 py-2 rounded-lg transition-all duration-300 ${isLinkActive("/#projects", "projects")
              ? "text-primary bg-shade-1"
              : "text-text-1 hover:text-primary hover:bg-shade-1"
              }`}
            onClick={toggleMobileMenu}
          >
            PROJECTS
          </Link>
          <Link
            href="/egp-notice"
            className={`block px-3 py-2 rounded-lg transition-all duration-300 ${pathname.includes("notice")
              ? "text-primary bg-shade-1"
              : "text-text-1 hover:text-primary hover:bg-shade-1"
              }`}
            onClick={toggleMobileMenu}
          >
            NOTICES
          </Link>
          <Link
            href="/about"
            className={`block px-3 py-2 rounded-lg transition-all duration-300 ${isLinkActive("/about")
              ? "text-primary bg-shade-1"
              : "text-text-1 hover:text-primary hover:bg-shade-1"
              }`}
            onClick={toggleMobileMenu}
          >
            ABOUT US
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
            <a href="#" className="hover:text-primary transition duration-400">
              <i className="fa-brands fa-instagram text-text-1 text-xl hover:text-primary transition duration-400"></i>
            </a>
            <a href="#" className="hover:text-primary transition duration-400">
              <i className="fa-brands fa-x-twitter text-text-1 text-xl hover:text-primary transition duration-400"></i>
            </a>
            <a href="#" className="hover:text-primary transition duration-400">
              <i className="fa-brands fa-linkedin-in text-text-1 text-xl hover:text-primary transition duration-400"></i>
            </a>
          </div>
          <div className="block lg:hidden">
            <Link
              href="/contact"
              className="w-full cursor-pointer relative inline-flex items-center justify-center px-8 py-2.5 overflow-hidden tracking-tighter text-white bg-primary rounded-tl-lg rounded-tr-lg rounded-bl-0 rounded-br-lg group"
              onClick={toggleMobileMenu}
            >
              <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-text-1 group-hover:h-full"></span>
              <span className="relative text-base font-semibold uppercase">
                Contact Us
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
