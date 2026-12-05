"use client";

import React, { useState } from "react";
import Image, { StaticImageData } from "next/image";
import { Landmark, Wrench, Layers } from "lucide-react";

// Official PNG Assets available in project
import ClientLogo1 from "@/assets/img/home/client-logo1.png"; // KSRM
import ClientLogo2 from "@/assets/img/home/client-logo2.png"; // BSRM
import ClientLogo3 from "@/assets/img/home/client-logo3.png"; // Fresh Cement
import ClientLogo4 from "@/assets/img/home/client-logo4.png"; // NRBC Bank
import ClientLogo5 from "@/assets/img/home/client-logo5.png"; // Seven Rings Cement

type FilterTab = "all" | "bank" | "rod" | "cement";

interface LeaderItem {
  id: string;
  name: string;
  subtitle?: string;
  category: "bank" | "rod" | "cement";
  image?: StaticImageData;
  accent?: string;
  badge?: string;
}

const bankItems: LeaderItem[] = [
  {
    id: "ncc-bank",
    name: "National Credit & Commerce Bank PLC",
    subtitle: "NCC Bank PLC",
    category: "bank",
    accent: "#1E3A8A",
    badge: "NCC",
  },
  {
    id: "pubali-bank",
    name: "Pubali Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    accent: "#15803D",
    badge: "PBL",
  },
  {
    id: "nrbc-bank",
    name: "NRBC Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    image: ClientLogo4,
  },
  {
    id: "modhumoti-bank",
    name: "Modhumoti Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    accent: "#0F766E",
    badge: "MBL",
  },
  {
    id: "jamuna-bank",
    name: "JAMUNA Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    accent: "#B91C1C",
    badge: "JBL",
  },
  {
    id: "standard-bank",
    name: "Standard Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    accent: "#1D4ED8",
    badge: "SBL",
  },
  {
    id: "agrani-bank",
    name: "Agrani Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    accent: "#047857",
    badge: "ABL",
  },
  {
    id: "uttara-bank",
    name: "Uttara Bank PLC",
    subtitle: "Partner Bank",
    category: "bank",
    accent: "#0369A1",
    badge: "UBL",
  },
];

const rodBrandItems: LeaderItem[] = [
  {
    id: "ksrm",
    name: "KSRM",
    subtitle: "Rod & Steel Brand",
    category: "rod",
    image: ClientLogo1,
  },
  {
    id: "bsrm",
    name: "BSRM",
    subtitle: "Rod & Steel Brand",
    category: "rod",
    image: ClientLogo2,
  },
  {
    id: "scram",
    name: "SCRAM",
    subtitle: "Rod & Steel Brand",
    category: "rod",
    accent: "#991B1B",
    badge: "SCRAM",
  },
  {
    id: "asbrm",
    name: "ASBRM",
    subtitle: "Rod & Steel Brand",
    category: "rod",
    accent: "#1E293B",
    badge: "ASBRM",
  },
  {
    id: "aks",
    name: "AKS",
    subtitle: "Abul Khair Steel (Rod)",
    category: "rod",
    accent: "#B45309",
    badge: "AKS",
  },
];

const cementBrandItems: LeaderItem[] = [
  {
    id: "shah-cement",
    name: "Shah Cement",
    subtitle: "Cement Brand",
    category: "cement",
    accent: "#B91C1C",
    badge: "SHAH",
  },
  {
    id: "fresh-cement",
    name: "FRESH Cement",
    subtitle: "Cement Brand",
    category: "cement",
    image: ClientLogo3,
  },
  {
    id: "premier-cement",
    name: "PREMIER Cement",
    subtitle: "Cement Brand",
    category: "cement",
    accent: "#1D4ED8",
    badge: "PREMIER",
  },
  {
    id: "aman-cement",
    name: "AMAN Cement",
    subtitle: "Cement Brand",
    category: "cement",
    accent: "#047857",
    badge: "AMAN",
  },
  {
    id: "crown-cement",
    name: "Crown Cement",
    subtitle: "Cement Brand",
    category: "cement",
    accent: "#C2410C",
    badge: "CROWN",
  },
  {
    id: "seven-rings-cement",
    name: "Seven Rings Cement",
    subtitle: "Cement Brand",
    category: "cement",
    image: ClientLogo5,
  },
  {
    id: "anwar-cement",
    name: "Anwar Cement",
    subtitle: "Anower Cement Brand",
    category: "cement",
    accent: "#0F766E",
    badge: "ANWAR",
  },
  {
    id: "scan-cement",
    name: "Scan Cement",
    subtitle: "Cement Brand",
    category: "cement",
    accent: "#4338CA",
    badge: "SCAN",
  },
];

const allBrandItems: LeaderItem[] = [...rodBrandItems, ...cementBrandItems];

const LeaderCard: React.FC<{ item: LeaderItem }> = ({ item }) => {
  if (item.image) {
    return (
      <div className="logo flex-shrink-0 w-[235px] sm:w-[247px] h-[106px] sm:h-[110px] rounded-[14px] bg-white border border-emerald-200/75 shadow-xs hover:shadow-md hover:border-primary/50 transition-all duration-300 flex items-center justify-center p-3 overflow-hidden relative">
        <Image
          src={item.image}
          alt={item.name}
          width={220}
          height={90}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const categoryLabel =
    item.category === "bank"
      ? "Bank"
      : item.category === "rod"
        ? "Rod Brand"
        : "Cement Brand";

  const CategoryIcon =
    item.category === "bank"
      ? Landmark
      : item.category === "rod"
        ? Wrench
        : Layers;

  return (
    <div className="logo flex-shrink-0 w-[235px] sm:w-[247px] h-[106px] sm:h-[110px] rounded-[14px] bg-white border border-emerald-200/75 shadow-xs hover:shadow-md hover:border-primary/50 transition-all duration-300 flex items-center gap-3.5 px-4 overflow-hidden relative">
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5"
        style={{ backgroundColor: item.accent || "#5AA469" }}
      />
      <div
        className="w-14 h-12 rounded-xl flex items-center justify-center text-white font-extrabold text-[10.5px] tracking-tight shrink-0 shadow-xs px-1 text-center leading-none"
        style={{ backgroundColor: item.accent || "#5AA469" }}
      >
        {item.badge || <CategoryIcon className="w-5 h-5" />}
      </div>
      <div className="min-w-0 text-left">
        <div className="text-[13.5px] font-extrabold text-slate-800 leading-snug line-clamp-2 font-primary">
          {item.name}
        </div>
        <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary mt-1.5">
          <CategoryIcon className="w-3 h-3 shrink-0" />
          <span>{categoryLabel}</span>
        </div>
      </div>
    </div>
  );
};

const ClientSlider: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");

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
            <h1 className="text-[16px] font-primary text-secondary bg-primary px-[20px] py-[5px] rounded-[30px] uppercase">
              OUR PRECIOUS CLIENTS
            </h1>
          </div>
          <h2 className="text-[32px] sm:text-[38px] lg:text-[42px] font-bold text-text-1 mb-[18px] uppercase font-primary">
            Trusted by Industry Leaders
          </h2>

          {/* Bank, Rod & Cement Filter Selector */}
          <div className="inline-flex flex-wrap justify-center items-center gap-1.5 bg-shade-1/80 p-1.5 rounded-xl border border-emerald-200/80 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-wide transition cursor-pointer border-0 ${
                activeFilter === "all"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("bank")}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-wide transition cursor-pointer border-0 ${
                activeFilter === "bank"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Bank ({bankItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("rod")}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-wide transition cursor-pointer border-0 ${
                activeFilter === "rod"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Rod ({rodBrandItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("cement")}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-wide transition cursor-pointer border-0 ${
                activeFilter === "cement"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-text-2 hover:bg-white/80"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Cement ({cementBrandItems.length})</span>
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

        {/* Rod Brands Row (when Rod tab selected) */}
        {showRodOnly && (
          <div className="btc-client-marquee-track max-w-full overflow-hidden">
            <div className="btc-client-marquee-left w-max flex flex-nowrap gap-6 sm:gap-8 items-center py-2">
              {[...rodBrandItems, ...rodBrandItems].map((item, index) => (
                <LeaderCard key={`rod-${item.id}-${index}`} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Cement Brands Row (when Cement tab selected) */}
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
