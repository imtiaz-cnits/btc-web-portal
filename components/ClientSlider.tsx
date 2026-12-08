"use client";

import React, { useState } from "react";
import Image, { StaticImageData } from "next/image";
import { Landmark, Wrench, Layers } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

// Existing Official Brand Logos in assets/img/home
import ClientLogo1 from "@/assets/img/home/client-logo1.png"; // KSRM
import ClientLogo2 from "@/assets/img/home/client-logo2.png"; // BSRM
import ClientLogo3 from "@/assets/img/home/client-logo3.png"; // Fresh Cement
import ClientLogo4 from "@/assets/img/home/client-logo4.png"; // NRBC Bank
import ClientLogo5 from "@/assets/img/home/client-logo5.png"; // Seven Rings Cement

// Official Downloaded Brand Logos in assets/img/brands
import NccBankLogo from "@/assets/img/brands/ncc-bank.png";
import PubaliBankLogo from "@/assets/img/brands/pubali-bank.png";
import ModhumotiBankLogo from "@/assets/img/brands/modhumoti-bank.png";
import JamunaBankLogo from "@/assets/img/brands/jamuna-bank.png";
import StandardBankLogo from "@/assets/img/brands/standard-bank.png";
import AgraniBankLogo from "@/assets/img/brands/agrani-bank.png";
import UttaraBankLogo from "@/assets/img/brands/uttara-bank.png";

import ScrmLogo from "@/assets/img/brands/scrm.png";
import AsbrmLogo from "@/assets/img/brands/asbrm.png";
import AksLogo from "@/assets/img/brands/aks.png";

import ShahCementLogo from "@/assets/img/brands/shah-cement.png";
import PremierCementLogo from "@/assets/img/brands/premier-cement.png";
import AmanCementLogo from "@/assets/img/brands/aman-cement.png";
import CrownCementLogo from "@/assets/img/brands/crown-cement.svg";
import AnwarCementLogo from "@/assets/img/brands/anwar-cement.jpg";
import ScanCementLogo from "@/assets/img/brands/scan-cement.jpg";

type FilterTab = "all" | "bank" | "rod" | "cement";

interface LeaderItem {
  id: string;
  name: string;
  category: "bank" | "rod" | "cement";
  image: StaticImageData | string;
}

const bankItems: LeaderItem[] = [
  { id: "ncc-bank", name: "National Credit & Commerce Bank PLC", category: "bank", image: NccBankLogo },
  { id: "pubali-bank", name: "Pubali Bank PLC", category: "bank", image: PubaliBankLogo },
  { id: "nrbc-bank", name: "NRBC Bank PLC", category: "bank", image: ClientLogo4 },
  { id: "modhumoti-bank", name: "Modhumoti Bank PLC", category: "bank", image: ModhumotiBankLogo },
  { id: "jamuna-bank", name: "Jamuna Bank PLC", category: "bank", image: JamunaBankLogo },
  { id: "standard-bank", name: "Standard Bank PLC", category: "bank", image: StandardBankLogo },
  { id: "agrani-bank", name: "Agrani Bank PLC", category: "bank", image: AgraniBankLogo },
  { id: "uttara-bank", name: "Uttara Bank PLC", category: "bank", image: UttaraBankLogo },
];

const rodBrandItems: LeaderItem[] = [
  { id: "ksrm", name: "KSRM", category: "rod", image: ClientLogo1 },
  { id: "bsrm", name: "BSRM", category: "rod", image: ClientLogo2 },
  { id: "scram", name: "SCRM (Salam Steel)", category: "rod", image: ScrmLogo },
  { id: "asbrm", name: "ASBRM", category: "rod", image: AsbrmLogo },
  { id: "aks", name: "AKS (Abul Khair Steel)", category: "rod", image: AksLogo },
];

const cementBrandItems: LeaderItem[] = [
  { id: "shah-cement", name: "Shah Cement", category: "cement", image: ShahCementLogo },
  { id: "fresh-cement", name: "Fresh Cement", category: "cement", image: ClientLogo3 },
  { id: "premier-cement", name: "Premier Cement", category: "cement", image: PremierCementLogo },
  { id: "aman-cement", name: "Aman Cement", category: "cement", image: AmanCementLogo },
  { id: "crown-cement", name: "Crown Cement", category: "cement", image: CrownCementLogo },
  { id: "seven-rings-cement", name: "Seven Rings Cement", category: "cement", image: ClientLogo5 },
  { id: "anwar-cement", name: "Anwar Cement", category: "cement", image: AnwarCementLogo },
  { id: "scan-cement", name: "Scan Cement", category: "cement", image: ScanCementLogo },
];

const allBrandItems: LeaderItem[] = [...rodBrandItems, ...cementBrandItems];

// Pure Logo-Only Card (NO text — official brand logo only)
const LeaderCard: React.FC<{ item: LeaderItem }> = ({ item }) => {
  return (
    <div
      title={item.name}
      className="logo flex-shrink-0 w-[215px] sm:w-[235px] h-[98px] sm:h-[106px] rounded-[14px] bg-white border border-emerald-200/75 shadow-xs hover:shadow-md hover:border-primary/60 hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-center px-5 py-3 overflow-hidden relative"
    >
      <Image
        src={item.image}
        alt={item.name}
        width={195}
        height={78}
        sizes="235px"
        quality={80}
        loading="lazy"
        decoding="async"
        className="max-w-full max-h-full w-auto h-auto object-contain"
      />
    </div>
  );
};

const ClientSlider: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const { isBn, t } = useLanguage();

  const showBanks = activeFilter === "all" || activeFilter === "bank";
  const showAllBrandsRow = activeFilter === "all";
  const showRodOnly = activeFilter === "rod";
  const showCementOnly = activeFilter === "cement";

  const totalCount =
    bankItems.length + rodBrandItems.length + cementBrandItems.length;

  return (
    <section className="client bg-secondary py-[48px] md:py-[80px] overflow-hidden">
      <div className="custom-container mx-auto px-3">
        <div className="theame_content text-center mb-[34px]">
          <div className="flex justify-center items-center gap-[10px] mb-[18px]">
            <h1
              className={`text-[15px] sm:text-[16px] text-secondary bg-primary px-[20px] py-[5px] rounded-[30px] ${
                isBn ? "font-bangla font-bold" : "font-primary uppercase"
              }`}
            >
              {t("আমাদের সম্মানিত পার্টনার", "OUR PRECIOUS CLIENTS")}
            </h1>
          </div>
          <h2
            className={`text-[28px] sm:text-[36px] lg:text-[42px] font-bold text-text-1 mb-[18px] ${
              isBn ? "font-bangla" : "uppercase font-primary"
            }`}
          >
            {t("শীর্ষস্থানীয় ব্যাংক ও ব্র্যান্ডসমূহ", "Trusted by Industry Leaders")}
          </h2>

          {/* Bank, Rod & Cement Filter Selector */}
          <div className="inline-flex flex-wrap justify-center items-center gap-1.5 bg-shade-1/80 p-1.5 rounded-xl border border-emerald-200/80 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition cursor-pointer border-0 ${
                isBn ? "font-bangla" : "uppercase"
              } ${
                activeFilter === "all"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              {t(`সকল (${totalCount})`, `All (${totalCount})`)}
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("bank")}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition cursor-pointer border-0 ${
                isBn ? "font-bangla" : "uppercase"
              } ${
                activeFilter === "bank"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{t(`ব্যাংক (${bankItems.length})`, `Bank (${bankItems.length})`)}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("rod")}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition cursor-pointer border-0 ${
                isBn ? "font-bangla" : "uppercase"
              } ${
                activeFilter === "rod"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{t(`রড (${rodBrandItems.length})`, `Rod (${rodBrandItems.length})`)}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("cement")}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition cursor-pointer border-0 ${
                isBn ? "font-bangla" : "uppercase"
              } ${
                activeFilter === "cement"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{t(`সিমেন্ট (${cementBrandItems.length})`, `Cement (${cementBrandItems.length})`)}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="box space-y-6">
        {/* Banks Row */}
        {showBanks && (
          <div className="btc-client-marquee-track max-w-full overflow-hidden">
            <div className="btc-client-marquee-left w-max flex flex-nowrap gap-6 sm:gap-8 items-center py-2">
              {[...bankItems, ...bankItems].map((item, index) => (
                <LeaderCard key={`bank-${item.id}-${index}`} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Combined Rod & Cement Brands Row (in All view) */}
        {showAllBrandsRow && (
          <div className="btc-client-marquee-track max-w-full overflow-hidden">
            <div className="btc-client-marquee-right w-max flex flex-nowrap gap-6 sm:gap-8 items-center py-2">
              {[...allBrandItems, ...allBrandItems].map((item, index) => (
                <LeaderCard key={`brand-${item.id}-${index}`} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Rod Brands Row */}
        {showRodOnly && (
          <div className="btc-client-marquee-track max-w-full overflow-hidden">
            <div className="btc-client-marquee-left w-max flex flex-nowrap gap-6 sm:gap-8 items-center py-2">
              {[...rodBrandItems, ...rodBrandItems].map((item, index) => (
                <LeaderCard key={`rod-${item.id}-${index}`} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Cement Brands Row */}
        {showCementOnly && (
          <div className="btc-client-marquee-track max-w-full overflow-hidden">
            <div className="btc-client-marquee-right w-max flex flex-nowrap gap-6 sm:gap-8 items-center py-2">
              {[...cementBrandItems, ...cementBrandItems].map((item, index) => (
                <LeaderCard key={`cement-${item.id}-${index}`} item={item} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ClientSlider;
