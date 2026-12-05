"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MapPin, PhoneCall, Mail, Globe, UserCheck, MessageCircle } from "lucide-react";

// Assets
import FooterLogo from "@/assets/icon/Logo.svg";

const WHATSAPP_OFFICE_URL = "https://wa.me/8801972805086";

const Footer: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  // Show the back to top button when scrolled down
  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 100);
    };
    window.addEventListener("scroll", handleScroll);
    handleScroll();
    setCurrentYear(new Date().getFullYear());
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="footer_wrap relative z-20">
      {/* CTA Start (Compact Wider Design across all pages) */}
      <section className="cta_section relative z-10 flow-root bg-secondary px-[16px] pt-[34px] text-center">
        <div className="cta relative z-10 block max-w-[920px] lg:max-w-[980px] w-full bg-primary mx-auto -mb-[32px] px-6 sm:px-10 py-4 sm:py-5 rounded-[18px] font-bold shadow-md">
          <h2 className="text-[14px] sm:text-[16px] md:text-[17.5px] pb-2.5 text-secondary font-semibold uppercase font-primary leading-snug tracking-wide">
            LOOKING FOR SOMEONE WHO CAN TRANSFORM IDEAS?
          </h2>
          <Link
            href="/contact"
            className="discuss_btn cursor-pointer relative inline-flex items-center justify-center px-5 py-1.5 overflow-hidden tracking-tighter text-secondary bg-text-1 rounded-tl-0 rounded-tr-lg rounded-bl-lg rounded-br-lg group transition-all duration-500"
          >
            <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-secondary group-hover:h-full"></span>
            <span className="relative text-[11.5px] sm:text-[12.5px] font-semibold text-white group-hover:text-text-1 transition-colors duration-500 uppercase font-secondary">
              LET&apos;S DISCUSS
            </span>
          </Link>
        </div>
      </section>
      {/* CTA End */}

      {/* Footer Start */}
      <footer className="relative z-0 bg-gradient-to-br from-[#effcf4] via-[#f7fdfb] to-[#eef7ff] border-t border-emerald-200/70">
        <div className="custom-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-start pt-[68px] pb-12 gap-8 lg:gap-10">
            {/* Left Brand Info */}
            <div className="information lg:col-span-5">
              <div className="mb-5 flex justify-start">
                <Image
                  src={FooterLogo}
                  alt="BTC Company Logo"
                  width={155}
                  height={52}
                  className="max-w-[155px] object-contain"
                />
              </div>
              <h2 className="max-w-[540px] text-[24px] sm:text-[27px] text-left text-primary mb-3 font-semibold font-primary uppercase leading-snug">
                IMPROVING PEOPLE&apos;S FUTURES THROUGH BUILDING INFRASTRUCTURE
              </h2>
              <p className="text-slate-600 text-sm sm:text-[15px] font-medium font-secondary mb-6 leading-relaxed">
                Building Technology &amp; Consultant &bull; S. Alom EGP Tender &amp; Consultant
              </p>

              {/* Social Icons (Facebook + WhatsApp) */}
              <div className="flex items-center gap-3 justify-start">
                <a
                  href="https://www.facebook.com/egpbtc"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Visit BTC Facebook Page"
                  className="relative w-11 h-11 rounded-full bg-text-1 text-secondary flex justify-center items-center text-lg shadow-md transition-all duration-300 group overflow-hidden hover:-translate-y-0.5"
                >
                  <span className="relative z-[2] group-hover:text-secondary">
                    <i className="fa-brands fa-facebook-f text-white group-hover:text-white"></i>
                  </span>
                  <span className="absolute w-0 h-0 transition-all duration-300 bg-[#1877F2] rounded-full group-hover:w-11 group-hover:h-11 z-[1]"></span>
                </a>

                <a
                  href={WHATSAPP_OFFICE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Chat on WhatsApp (Office: 01972-805086)"
                  className="relative w-11 h-11 rounded-full bg-[#25D366] text-white flex justify-center items-center text-xl shadow-md shadow-[#25D366]/30 transition-all duration-300 group overflow-hidden hover:-translate-y-0.5"
                >
                  <span className="relative z-[2]">
                    <i className="fa-brands fa-whatsapp text-white"></i>
                  </span>
                  <span className="absolute w-0 h-0 transition-all duration-300 bg-[#128C7E] rounded-full group-hover:w-11 group-hover:h-11 z-[1]"></span>
                </a>
              </div>
            </div>

            {/* Right Modern Highlighted Contact Information Card */}
            <div className="contact_wrapper lg:col-span-7 w-full">
              <div className="relative rounded-2xl bg-white/90 backdrop-blur-md border border-emerald-200/85 shadow-[0_12px_36px_rgba(16,185,129,0.10)] p-5 sm:p-6 overflow-hidden">
                {/* Top Accent Strip */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-[#FAC410] to-[#25D366]"
                />

                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <span className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-amber-50 border border-emerald-200/80 uppercase font-primary tracking-wide">
                    <span className="w-2 h-2 rounded-full bg-primary"></span>
                    CONTACT INFORMATION
                  </span>

                  <a
                    href={WHATSAPP_OFFICE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] !text-white text-xs sm:text-[13px] font-bold shadow-sm shadow-[#25D366]/30 transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <i className="fa-brands fa-whatsapp text-base text-white"></i>
                    <span>WhatsApp Office: 01972-805086</span>
                  </a>
                </div>

                {/* Leadership Cards (from Visiting Cards) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
                  {/* Managing Director */}
                  <div className="rounded-xl bg-gradient-to-br from-emerald-50/90 to-white border border-emerald-200/80 p-3.5 hover:border-primary/60 hover:shadow-sm transition-all">
                    <div className="flex items-start gap-2.5">
                      <span className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-0.5">
                        <UserCheck className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold text-slate-900 leading-snug">
                          Engr. Md. Shah Alom (Abir)
                        </h3>
                        <p className="text-[12px] font-bold text-emerald-700 leading-tight mt-0.5">
                          Managing Director &bull; B.Sc. in Engr. (Civil)
                        </p>
                        <a
                          href="tel:01711805086"
                          className="inline-flex items-center gap-1.5 mt-2 text-[13.5px] font-bold text-slate-800 hover:text-primary transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>01711-805086</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Executive Director */}
                  <div className="rounded-xl bg-gradient-to-br from-sky-50/90 to-white border border-sky-200/80 p-3.5 hover:border-sky-400/70 hover:shadow-sm transition-all">
                    <div className="flex items-start gap-2.5">
                      <span className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-700 flex items-center justify-center shrink-0 mt-0.5">
                        <UserCheck className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold text-slate-900 leading-snug">
                          Md. Imran Hasan
                        </h3>
                        <p className="text-[12px] font-bold text-sky-700 leading-tight mt-0.5">
                          Executive Director
                        </p>
                        <a
                          href="tel:01711010929"
                          className="inline-flex items-center gap-1.5 mt-2 text-[13.5px] font-bold text-slate-800 hover:text-sky-700 transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span>01711-010929</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Office Address, WhatsApp, Email & Web */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-emerald-100">
                  {/* Office Location */}
                  <a
                    href="https://maps.google.com/?q=L.M.B+Market,+Abdul+Hamid+Road,+Pabna"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/90 hover:bg-emerald-50/70 border border-slate-200/70 hover:border-emerald-300/70 transition-all group"
                  >
                    <span className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div className="text-left">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        Office Address
                      </span>
                      <span className="block text-[13px] font-semibold text-slate-800 group-hover:text-primary leading-snug mt-0.5">
                        L.M.B Market-1st Floor (Bina-Bani Hall Side), Abdul Hamid Road, Pabna.
                      </span>
                    </div>
                  </a>

                  {/* Email, WhatsApp Off & Website */}
                  <div className="flex flex-col justify-center gap-2 p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/70">
                    <a
                      href={WHATSAPP_OFFICE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-[13px] font-bold text-[#128C7E] hover:text-[#25D366] transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0">
                        <MessageCircle className="w-3.5 h-3.5" />
                      </span>
                      <span>01972-805086 (Off. WhatsApp)</span>
                    </a>

                    <a
                      href="mailto:salomdhaka@gmail.com"
                      className="flex items-center gap-2 text-[13px] font-semibold text-slate-800 hover:text-primary transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#FAC410]/25 text-amber-800 flex items-center justify-center shrink-0">
                        <Mail className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">salomdhaka@gmail.com</span>
                    </a>

                    <a
                      href="https://www.egpbtc.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-[13px] font-semibold text-slate-800 hover:text-primary transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Globe className="w-3.5 h-3.5" />
                      </span>
                      <span>www.egpbtc.com</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-primary/20 bg-white/50">
          <div className="custom-container py-4">
            <div className="flex flex-col md:flex-row justify-between items-center gap-3 text-text-2 font-secondary text-sm">
              <p className="text-sm leading-normal">
                © {currentYear} Building Technology &amp; Consultant. All rights reserved.
              </p>
              <p className="text-sm leading-normal">
                Design &amp; Developed by{" "}
                <a
                  href="https://codenextit.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="!text-primary font-bold hover:underline"
                >
                  CODENEXT IT
                </a>
              </p>
            </div>
          </div>
        </div>
      </footer>
      {/* Footer End */}

      {/* Floating Round WhatsApp Button (Sits above Back-to-Top; smoothly drops down when Back-to-Top hides) */}
      <a
        href={WHATSAPP_OFFICE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Office 01972-805086"
        title="WhatsApp Office: 01972-805086"
        className={`print:hidden fixed right-6 sm:right-8 z-50 w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] !text-white shadow-lg shadow-[#25D366]/40 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 ${
          isVisible ? "bottom-[88px] sm:bottom-[92px]" : "bottom-6 sm:bottom-8"
        }`}
      >
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-30 pointer-events-none"></span>
        <i className="fa-brands fa-whatsapp text-[24px] text-white relative z-10"></i>
      </a>

      {/* Back to Top Button */}
      <button
        onClick={scrollToTop}
        aria-label="Back to top"
        className={`print:hidden fixed bottom-6 sm:bottom-8 right-6 sm:right-8 z-50 bg-primary text-secondary w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:bg-text-1 hover:-translate-y-1 cursor-pointer ${
          isVisible
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-10 pointer-events-none"
        }`}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 15l-6-6-6 6" />
        </svg>
      </button>
    </div>
  );
};

export default Footer;
