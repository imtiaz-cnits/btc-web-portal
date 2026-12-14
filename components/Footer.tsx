"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  MapPin,
  PhoneCall,
  Mail,
  Globe,
  UserCheck,
  MessageCircle,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { EgpWatermarkLogo } from "@/components/ServiceCardWatermarks";

// Assets
import FooterLogo from "@/assets/icon/Logo.svg";
import BtcLogoMark from "@/assets/icon/fav-logo.svg";

const WHATSAPP_OFFICE_URL = "https://wa.me/8801972805086";

const Footer: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const { isBn, t } = useLanguage();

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
          <h2
            className={`text-[14px] sm:text-[16px] md:text-[17.5px] pb-2.5 text-secondary font-semibold leading-snug tracking-wide ${
              isBn ? "font-bangla" : "uppercase font-primary"
            }`}
          >
            {t(
              "আপনার পরিকল্পনাকে বাস্তবে রূপ দেওয়ার দক্ষ সহযোগী খুঁজছেন?",
              "LOOKING FOR SOMEONE WHO CAN TRANSFORM IDEAS?"
            )}
          </h2>
          <Link
            href="/contact"
            className="discuss_btn cursor-pointer relative inline-flex items-center justify-center px-5 py-1.5 overflow-hidden tracking-tighter text-secondary bg-text-1 rounded-tl-0 rounded-tr-lg rounded-bl-lg rounded-br-lg group transition-all duration-500"
          >
            <span className="absolute bottom-0 left-0 right-0 h-0 transition-all duration-500 ease-out bg-secondary group-hover:h-full"></span>
            <span
              className={`relative text-[11.5px] sm:text-[12.5px] font-semibold text-white group-hover:text-text-1 transition-colors duration-500 ${
                isBn ? "font-bangla" : "uppercase font-secondary"
              }`}
            >
              {t("আলোচনা করুন", "LET'S DISCUSS")}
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
              <h2
                className={`max-w-[540px] text-[22px] sm:text-[26px] text-left text-primary mb-4 font-semibold leading-snug ${
                  isBn ? "font-bangla" : "font-primary uppercase"
                }`}
              >
                {t(
                  "আধুনিক অবকাঠামো নির্মাণের মাধ্যমে মানুষের ভবিষ্যৎ উন্নয়ন",
                  "IMPROVING PEOPLE'S FUTURES THROUGH BUILDING INFRASTRUCTURE"
                )}
              </h2>

              {/* Highlighted Dual Company Identity Showcase */}
              <div className="space-y-2.5 mb-6 max-w-[460px]">
                <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-red-50/95 via-white to-rose-50/70 border border-red-200/90 shadow-xs">
                  <span className="w-12 h-10 rounded-lg bg-white border border-red-200/90 p-1 flex items-center justify-center shrink-0 shadow-xs">
                    <Image
                      src={BtcLogoMark}
                      alt="BTC Logo"
                      width={30}
                      height={36}
                      className="h-8 w-auto object-contain"
                    />
                  </span>
                  <div className="min-w-0 text-left">
                    <div
                      className={`text-[14.5px] sm:text-[15.5px] font-extrabold bg-gradient-to-r from-red-700 to-rose-600 bg-clip-text text-transparent leading-tight ${
                        isBn ? "font-bangla" : "font-primary"
                      }`}
                    >
                      {t(
                        "বিল্ডিং টেকনোলজি এন্ড কন্সালটেন্ট",
                        "Building Technology & Consultant"
                      )}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500 mt-0.5">
                      {t(
                        "আর্কিটেকচারাল, স্ট্রাকচারাল ও কনস্ট্রাকশন কনসালটেন্সি",
                        "Architectural, Structural & Construction Consultancy"
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-50/95 via-white to-violet-50/70 border border-purple-200/90 shadow-xs">
                  <span className="w-12 h-10 rounded-lg bg-white border border-purple-200/90 p-1 flex items-center justify-center shrink-0 shadow-xs">
                    <EgpWatermarkLogo className="w-10 h-auto max-h-8 object-contain" />
                  </span>
                  <div className="min-w-0 text-left">
                    <div
                      className={`text-[14.5px] sm:text-[15.5px] font-extrabold bg-gradient-to-r from-purple-800 to-violet-600 bg-clip-text text-transparent leading-tight ${
                        isBn ? "font-bangla" : "font-primary"
                      }`}
                    >
                      {t(
                        "এস. আলম ইজিপি-টেন্ডার কন্সালটেন্ট",
                        "S. Alom EGP Tender & Consultant"
                      )}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500 mt-0.5">
                      {t(
                        "ই-জিপি টেন্ডার সাবমিশন, লাইসেন্স ও রেজিস্ট্রেশন সেবা",
                        "e-GP Tender Submission, Enlistment & Licensing"
                      )}
                    </div>
                  </div>
                </div>
              </div>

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
                  <span
                    className={`inline-flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-amber-50 border border-emerald-200/80 tracking-wide ${
                      isBn ? "font-bangla" : "uppercase font-primary"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-primary"></span>
                    {t("যোগাযোগের তথ্য", "CONTACT INFORMATION")}
                  </span>

                  <a
                    href={WHATSAPP_OFFICE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1ea952] !text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#25D366]/30 transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <MessageCircle className="w-4 h-4 text-white" />
                    <span>
                      {t("হোয়াটসঅ্যাপ অফিস:", "WhatsApp Office:")} 01972-805086
                    </span>
                  </a>
                </div>

                {/* Highlighted Director Badge */}
                <div className="mb-4 p-3.5 rounded-xl bg-gradient-to-r from-[#f0fdf4] via-[#ecfdf5] to-[#fefce8] border border-emerald-200/90 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-emerald-700 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] sm:text-[17px] font-bold text-slate-900 font-primary leading-snug">
                      Engr. Md. Shah Alom
                    </h3>
                    <p className="text-xs sm:text-[13.5px] font-semibold text-emerald-700 m-0">
                      B.Sc. Engr. (Civil) &bull;{" "}
                      {t("ম্যানেজিং ডিরেক্টর", "Managing Director")}
                    </p>
                  </div>
                </div>

                {/* Contact Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Mobile Numbers */}
                  <div className="p-3.5 rounded-xl bg-slate-50/90 hover:bg-emerald-50/60 border border-slate-200/80 hover:border-emerald-300 transition-all duration-300">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                        <PhoneCall className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          {t("মোবাইল নম্বর", "Mobile Number")}
                        </p>
                        <div className="space-y-0.5 text-[13.5px] sm:text-[14px] font-bold text-slate-800">
                          <a
                            href="tel:01711805086"
                            className="block hover:text-primary transition-colors"
                          >
                            01711-805086{" "}
                            <span className="text-emerald-700 font-semibold text-xs">
                              {t("(শাহ আলম)", "(Shah Alom)")}
                            </span>
                          </a>
                          <a
                            href="tel:01711010929"
                            className="block hover:text-primary transition-colors"
                          >
                            01711-010929{" "}
                            <span className="text-sky-700 font-semibold text-xs">
                              {t("(ইমরান)", "(Imran)")}
                            </span>
                          </a>
                          <a
                            href={WHATSAPP_OFFICE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[#128C7E] hover:text-[#25D366] transition-colors"
                          >
                            <i className="fa-brands fa-whatsapp text-[14px] text-[#25D366]"></i>
                            <span>01972-805086</span>
                            <span className="text-[11px] font-semibold">
                              {t("(অফিস)", "(Office)")}
                            </span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="p-3.5 rounded-xl bg-slate-50/90 hover:bg-amber-50/60 border border-slate-200/80 hover:border-amber-300 transition-all duration-300">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                        <Mail className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          {t("ইমেইল ঠিকানা", "Email Address")}
                        </p>
                        <div className="space-y-1 text-[13.5px] sm:text-[14px] font-bold text-slate-800 break-all">
                          <a
                            href="mailto:salomdhaka@gmail.com"
                            className="block hover:text-primary transition-colors"
                          >
                            salomdhaka@gmail.com
                          </a>
                          <a
                            href="mailto:info@egpbtc.com"
                            className="block text-slate-600 font-semibold hover:text-primary transition-colors"
                          >
                            info@egpbtc.com
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Address */}
                  <div className="p-3.5 rounded-xl bg-slate-50/90 hover:bg-sky-50/60 border border-slate-200/80 hover:border-sky-300 transition-all duration-300">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          {t("অফিসের ঠিকানা", "Office Address")}
                        </p>
                        <p className="text-[13.5px] sm:text-[14px] font-bold text-slate-800 leading-snug m-0">
                          L.M.B Market-1st Floor (Bina-Bani Hall Side), Abdul
                          Hamid Road, Pabna.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Website */}
                  <div className="p-3.5 rounded-xl bg-slate-50/90 hover:bg-emerald-50/60 border border-slate-200/80 hover:border-emerald-300 transition-all duration-300">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center flex-shrink-0">
                        <Globe className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          {t("ওয়েবসাইট", "Website")}
                        </p>
                        <a
                          href="https://www.egpbtc.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[14px] font-bold text-primary hover:underline break-all"
                        >
                          www.egpbtc.com
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Copy Right Start */}
        <div className="copy_right border-t border-emerald-200/70 bg-white/50">
          <div className="custom-container">
            <div className="flex flex-col sm:flex-row justify-between items-center py-5 text-center sm:text-left gap-3">
              <div className="text-slate-600 text-sm font-medium font-secondary">
                &copy; <span>{currentYear}</span>{" "}
                <Link
                  href="/"
                  className="text-primary font-bold hover:underline"
                >
                  BTC
                </Link>{" "}
                &mdash;{" "}
                {t("সর্বস্বত্ব সংরক্ষিত", "All Rights Reserved")}
              </div>
              <div className="text-slate-600 text-sm font-medium font-secondary">
                {t("ডেভেলপ করেছেন", "Developed by")}{" "}
                <a
                  href="https://codenextit.com.bd/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-bold"
                >
                  CodeNext IT
                </a>
              </div>
            </div>
          </div>
        </div>
        {/* Copy Right End */}
      </footer>
      {/* Footer End */}

      {/* Floating Right Action Stack: WhatsApp Button smoothly slides down when Back-to-Top is hidden */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col items-center gap-3">
        <a
          href={WHATSAPP_OFFICE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp Office (01972-805086)"
          title="WhatsApp Office: 01972-805086"
          className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_6px_20px_rgba(37,211,102,0.45)] hover:bg-[#1ebe5d] hover:scale-105 transition-all duration-300"
        >
          <span className="absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-30 animate-ping pointer-events-none"></span>
          <i className="fa-brands fa-whatsapp text-[24px] text-white relative z-10"></i>
        </a>

        <button
          id="backToTop"
          type="button"
          onClick={scrollToTop}
          aria-label="Back to Top"
          title="Back to Top"
          className={`flex items-center justify-center rounded-full bg-primary text-white shadow-lg hover:bg-text-1 transition-all duration-300 cursor-pointer border-0 overflow-hidden ${
            isVisible
              ? "h-12 w-12 opacity-100 scale-100"
              : "h-0 w-0 opacity-0 scale-0 pointer-events-none -mt-3"
          }`}
        >
          <i className="fa-solid fa-arrow-up text-lg"></i>
        </button>
      </div>
    </div>
  );
};

export default Footer;
