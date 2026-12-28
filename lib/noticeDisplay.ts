import { parseNoticeTableData, tableSpecToRowsArray } from "@/lib/tableEngine/normalizer";
import { isSelectedWinnerValue } from "@/lib/tableEngine/sortRows";

const IGNORED_DEPT_PARENS = new Set([
  "LTM",
  "OTM",
  "OSTETM",
  "RFQ",
  "RFM",
  "TQM",
  "METHOD",
  "LTM METHOD",
  "OTM METHOD",
  "CIVIL",
  "ELECTRICAL",
  "MECHANICAL",
  "BD",
  "TK",
  "NA",
  "N/A",
]);

const KNOWN_DEPT_PATTERNS: Array<{ code: string; regex: RegExp; bnFallback?: string }> = [
  { code: "PWD", regex: /(^|[^A-Z0-9])PWD([^A-Z0-9]|$)|গণপূর্ত/i },
  {
    code: "LGED",
    regex:
      /(^|[^A-Z0-9])LGED([^A-Z0-9]|$)|স্থানীয় সরকার প্রকৌশল|স্থানীয় সরকার প্রকৌশল|এল[\s,\.]*জি[\s,\.]*ই[\s,\.]*ডি/i,
  },
  {
    code: "RHD",
    regex: /(^|[^A-Z0-9])RHD([^A-Z0-9]|$)|সড়ক ও জনপথ|সড়ক ও জনপথ|আর[\s,\.]*এইচ[\s,\.]*ডি/i,
  },
  {
    code: "BADC",
    regex: /(^|[^A-Z0-9])BADC([^A-Z0-9]|$)|বিএডিসি|কৃষি উন্নয়ন কর্পোরেশন|কৃষি উন্নয়ন কর্পোরেশন/i,
  },
  {
    code: "BWDB",
    regex: /(^|[^A-Z0-9])BWDB([^A-Z0-9]|$)|পানি উন্নয়ন বোর্ড|পানি উন্নয়ন বোর্ড|পাউবো/i,
  },
  { code: "EED", regex: /(^|[^A-Z0-9])EED([^A-Z0-9]|$)|শিক্ষা প্রকৌশল/i },
  { code: "HED", regex: /(^|[^A-Z0-9])HED([^A-Z0-9]|$)|স্বাস্থ্য প্রকৌশল/i },
  { code: "DPHE", regex: /(^|[^A-Z0-9])DPHE([^A-Z0-9]|$)|জনস্বাস্থ্য প্রকৌশল/i },
  { code: "FOOD", regex: /(^|[^A-Z0-9])FOOD([^A-Z0-9]|$)|খাদ্য অধিদপ্তর/i },
  { code: "BPDB", regex: /(^|[^A-Z0-9])B?PDB([^A-Z0-9]|$)|বিদ্যুৎ উন্নয়ন বোর্ড|বিদ্যুৎ উন্নয়ন বোর্ড/i },
  { code: "BREB", regex: /(^|[^A-Z0-9])B?REB([^A-Z0-9]|$)|পল্লী বিদ্যুতায়ন|পল্লী বিদ্যুতায়ন/i },
  { code: "NESCO", regex: /(^|[^A-Z0-9])NESCO([^A-Z0-9]|$)|নেসকো/i },
  { code: "PGCB", regex: /(^|[^A-Z0-9])PGCB([^A-Z0-9]|$)/i },
  { code: "WASA", regex: /(^|[^A-Z0-9])WASA([^A-Z0-9]|$)|ওয়াসা|ওয়াসা/i },
  { code: "ADP", regex: /(^|[^A-Z0-9])ADP([^A-Z0-9]|$)/i },
  { code: "Pourashava", bnFallback: "পৌরসভা", regex: /পৌরসভা|pourashava|municipality/i },
  { code: "ZP", bnFallback: "জেলা পরিষদ", regex: /জেলা পরিষদ|zilla\s*parishad/i },
  { code: "UZP", bnFallback: "উপজেলা পরিষদ", regex: /উপজেলা পরিষদ|upazila\s*parishad/i },
];

// All 64 districts of Bangladesh + common Pabna upazilas (districts checked first)
const BANGLADESH_DISTRICTS: Array<{ bn: string; en: string; regex: RegExp }> = [
  { bn: "পাবনা", en: "Pabna", regex: /পাবনা|pabna/i },
  { bn: "ঢাকা", en: "Dhaka", regex: /ঢাকা|dhaka/i },
  { bn: "খুলনা", en: "Khulna", regex: /খুলনা|khulna/i },
  { bn: "রাজশাহী", en: "Rajshahi", regex: /রাজশাহী|rajshahi/i },
  { bn: "সিরাজগঞ্জ", en: "Sirajganj", regex: /সিরাজগঞ্জ|sirajganj/i },
  { bn: "নাটোর", en: "Natore", regex: /নাটোর|natore/i },
  { bn: "বগুড়া", en: "Bogura", regex: /বগুড়া|বগুড়া|bogura|bogra/i },
  { bn: "কুষ্টিয়া", en: "Kushtia", regex: /কুষ্টিয়া|কুষ্টিয়া|kushtia/i },
  { bn: "ফরিদপুর", en: "Faridpur", regex: /ফরিদপুর|faridpur/i },
  { bn: "চট্টগ্রাম", en: "Chattogram", regex: /চট্টগ্রাম|chattogram|chittagong/i },
  { bn: "সিলেট", en: "Sylhet", regex: /সিলেট|sylhet/i },
  { bn: "বরিশাল", en: "Barishal", regex: /বরিশাল|barishal|barisal/i },
  { bn: "রংপুর", en: "Rangpur", regex: /রংপুর|rangpur/i },
  { bn: "ময়মনসিংহ", en: "Mymensingh", regex: /ময়মনসিংহ|ময়মনসিংহ|mymensingh/i },
  { bn: "কুমিল্লা", en: "Cumilla", regex: /কুমিল্লা|cumilla|comilla/i },
  { bn: "যশোর", en: "Jashore", regex: /যশোর|jashore|jessore/i },
  { bn: "বাগেরহাট", en: "Bagerhat", regex: /বাগেরহাট|bagerhat/i },
  { bn: "সাতক্ষীরা", en: "Satkhira", regex: /সাতক্ষীরা|satkhira/i },
  { bn: "চুয়াডাঙ্গা", en: "Chuadanga", regex: /চুয়াডাঙ্গা|চুয়াডাঙ্গা|chuadanga/i },
  { bn: "মেহেরপুর", en: "Meherpur", regex: /মেহেরপুর|meherpur/i },
  { bn: "ঝিনাইদহ", en: "Jhenaidah", regex: /ঝিনাইদহ|jhenaidah/i },
  { bn: "মাগুরা", en: "Magura", regex: /মাগুরা|magura/i },
  { bn: "নড়াইল", en: "Narail", regex: /নড়াইল|নড়াইল|narail/i },
  { bn: "নওগাঁ", en: "Naogaon", regex: /নওগাঁ|naogaon/i },
  { bn: "চাঁপাইনবাবগঞ্জ", en: "Chapainawabganj", regex: /চাঁপাইনবাবগঞ্জ|নবাবগঞ্জ|chapainawabganj/i },
  { bn: "জয়পুরহাট", en: "Joypurhat", regex: /জয়পুরহাট|জয়পুরহাট|joypurhat/i },
  { bn: "দিনাজপুর", en: "Dinajpur", regex: /দিনাজপুর|dinajpur/i },
  { bn: "গাইবান্ধা", en: "Gaibandha", regex: /গাইবান্ধা|gaibandha/i },
  { bn: "কুড়িগ্রাম", en: "Kurigram", regex: /কুড়িগ্রাম|কুড়িগ্রাম|kurigram/i },
  { bn: "লালমনিরহাট", en: "Lalmonirhat", regex: /লালমনিরহাট|lalmonirhat/i },
  { bn: "নীলফামারী", en: "Nilphamari", regex: /নীলফামারী|nilphamari/i },
  { bn: "পঞ্চগড়", en: "Panchagarh", regex: /পঞ্চগড়|পঞ্চগড়|panchagarh/i },
  { bn: "ঠাকুরগাঁও", en: "Thakurgaon", regex: /ঠাকুরগাঁও|thakurgaon/i },
  { bn: "জামালপুর", en: "Jamalpur", regex: /জামালপুর|jamalpur/i },
  { bn: "নেত্রকোনা", en: "Netrokona", regex: /নেত্রকোনা|নেত্রকোণা|netrokona/i },
  { bn: "শেরপুর", en: "Sherpur", regex: /শেরপুর|sherpur/i },
  { bn: "হবিগঞ্জ", en: "Habiganj", regex: /হবিগঞ্জ|habiganj/i },
  { bn: "মৌলভীবাজার", en: "Moulvibazar", regex: /মৌলভীবাজার|moulvibazar/i },
  { bn: "সুনামগঞ্জ", en: "Sunamganj", regex: /সুনামগঞ্জ|sunamganj/i },
  { bn: "বরগুনা", en: "Barguna", regex: /বরগুনা|barguna/i },
  { bn: "ভোলা", en: "Bhola", regex: /ভোলা|bhola/i },
  { bn: "ঝালকাঠি", en: "Jhalokati", regex: /ঝালকাঠি|ঝালকাঠী|jhalokati|jhalakathi/i },
  { bn: "পটুয়াখালী", en: "Patuakhali", regex: /পটুয়াখালী|পটুয়াখালী|patuakhali/i },
  { bn: "পিরোজপুর", en: "Pirojpur", regex: /পিরোজপুর|pirojpur/i },
  { bn: "ব্রাহ্মণবাড়িয়া", en: "Brahmanbaria", regex: /ব্রাহ্মণবাড়িয়া|ব্রাহ্মণবাড়িয়া|brahmanbaria/i },
  { bn: "চাঁদপুর", en: "Chandpur", regex: /চাঁদপুর|chandpur/i },
  { bn: "লক্ষ্মীপুর", en: "Lakshmipur", regex: /লক্ষ্মীপুর|lakshmipur/i },
  { bn: "নোয়াখালী", en: "Noakhali", regex: /নোয়াখালী|নোয়াখালী|noakhali/i },
  { bn: "ফেনী", en: "Feni", regex: /ফেনী|feni/i },
  { bn: "কক্সবাজার", en: "Cox's Bazar", regex: /কক্সবাজার|cox'?s?\s*bazar/i },
  { bn: "বান্দরবান", en: "Bandarban", regex: /বান্দরবান|bandarban/i },
  { bn: "খাগড়াছড়ি", en: "Khagrachhari", regex: /খাগড়াছড়ি|খাগড়াছড়ি|khagrachh?ari/i },
  { bn: "রাঙ্গামাটি", en: "Rangamati", regex: /রাঙ্গামাটি|রাঙামাটি|rangamati/i },
  { bn: "গাজীপুর", en: "Gazipur", regex: /গাজীপুর|gazipur/i },
  { bn: "গোপালগঞ্জ", en: "Gopalganj", regex: /গোপালগঞ্জ|gopalganj/i },
  { bn: "কিশোরগঞ্জ", en: "Kishoreganj", regex: /কিশোরগঞ্জ|kishoreganj/i },
  { bn: "মাদারীপুর", en: "Madaripur", regex: /মাদারীপুর|madaripur/i },
  { bn: "মানিকগঞ্জ", en: "Manikganj", regex: /মানিকগঞ্জ|manikganj/i },
  { bn: "মুন্সীগঞ্জ", en: "Munshiganj", regex: /মুন্সীগঞ্জ|মুন্সিগঞ্জ|munshiganj/i },
  { bn: "নারায়ণগঞ্জ", en: "Narayanganj", regex: /নারায়ণগঞ্জ|নারায়ণগঞ্জ|narayanganj/i },
  { bn: "নরসিংদী", en: "Narsingdi", regex: /নরসিংদী|narsingdi/i },
  { bn: "রাজবাড়ী", en: "Rajbari", regex: /রাজবাড়ী|রাজবাড়ী|রাজবাড়ি|rajbari/i },
  { bn: "শরীয়তপুর", en: "Shariatpur", regex: /শরীয়তপুর|শরীয়তপুর|shariatpur/i },
  { bn: "টাঙ্গাইল", en: "Tangail", regex: /টাঙ্গাইল|tangail/i },
];

const PABNA_UPAZILAS: Array<{ bn: string; en: string; regex: RegExp }> = [
  { bn: "ঈশ্বরদী", en: "Ishwardi", regex: /ঈশ্বরদী|ishwardi/i },
  { bn: "চাটমোহর", en: "Chatmohar", regex: /চাটমোহর|chatmohar/i },
  { bn: "সুজানগর", en: "Sujanagar", regex: /সুজানগর|sujanagar/i },
  { bn: "বেড়া", en: "Bera", regex: /বেড়া|বেড়া|bera/i },
  { bn: "ভাঙ্গুড়া", en: "Bhangura", regex: /ভাঙ্গুড়া|ভাঙ্গুড়া|ভাঙ্গুরা|bhangura/i },
  { bn: "আটঘরিয়া", en: "Atgharia", regex: /আটঘরিয়া|আটঘরিয়া|atgharia/i },
  { bn: "সাঁথিয়া", en: "Santhia", regex: /সাঁথিয়া|সাঁথিয়া|সাথিয়া|সাথিয়া|santhia/i },
];

const isDepartmentParenToken = (innerRaw: string): boolean => {
  const upper = (innerRaw || "").trim().toUpperCase();
  if (!upper || upper.length < 2 || upper.length > 16) return false;
  if (IGNORED_DEPT_PARENS.has(upper)) return false;
  if (/^\d/.test(upper)) return false;
  if (upper.includes("METHOD") || upper.startsWith("FY")) return false;
  return /^[A-Z][A-Z0-9/&.\-\s]{1,15}$/.test(upper);
};

/**
 * Strips parenthesized/braced department abbreviations such as "(LGED)", "(PWD)",
 * "(BADC)", "(BWDB)", "(BWDB WD)", "(RHD)", "(FOOD)", etc. from published notice
 * titles, table office names, subtitles, WhatsApp/Email shares, Quick View, Print, & PDF.
 * Preserves "(LTM Method)", "(OTM Method)", "(2026-2027)", etc.
 */
export function stripNoticeDepartmentTag(text?: string | null): string {
  const raw = String(text || "");
  if (!raw.trim()) return "";

  const stripped = raw.replace(
    /\s*[\(\{]\s*([^(){}]{2,20})\s*[\)\}]/g,
    (fullMatch, inner) => (isDepartmentParenToken(inner) ? "" : fullMatch),
  );

  return stripped
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,।.;:])/g, "$1")
    .trim();
}

const detectPlaceName = (source: string, isBn: boolean): string => {
  if (!source) return "";
  for (const dist of BANGLADESH_DISTRICTS) {
    if (dist.regex.test(source)) {
      return isBn ? dist.bn : dist.en;
    }
  }
  for (const upz of PABNA_UPAZILAS) {
    if (upz.regex.test(source)) {
      return isBn ? upz.bn : upz.en;
    }
  }
  return "";
};

const detectDepartmentCode = (source: string, isBn: boolean): string => {
  if (!source) return "";

  // 1. Explicit parenthesized/braced abbreviation in text (e.g. "(BWDB)", "(RHD)", "(BADC)", "(LGED)", "(FOOD)")
  const parenMatches = Array.from(source.matchAll(/[\(\{]\s*([^(){}]{2,20})\s*[\)\}]/g));
  for (const m of parenMatches) {
    const inner = (m[1] || "").trim();
    if (isDepartmentParenToken(inner)) {
      return inner.toUpperCase();
    }
  }

  // 2. Known Bangladesh procurement department keywords
  for (const dept of KNOWN_DEPT_PATTERNS) {
    if (dept.regex.test(source)) {
      return isBn && dept.bnFallback ? dept.bnFallback : dept.code;
    }
  }

  return "";
};

export interface NoticeDepartmentMeta {
  code: string;
  place: string;
  fullLabel: string;
}

/**
 * Extracts dynamic department code and district/place separately for UI badges
 * (e.g. Admin dashboard icon department column) while keeping fullLabel consistent.
 */
export function extractNoticeDepartmentMeta(
  title: string,
  tableData?: string | null,
  isBn = true,
): NoticeDepartmentMeta {
  const rawTitle = (title || "").trim();
  let code = detectDepartmentCode(rawTitle, isBn);
  let place = detectPlaceName(rawTitle, isBn);

  if ((!code || !place) && tableData) {
    try {
      const v3Data = parseNoticeTableData(tableData);
      const firstTable = v3Data.tables?.[0];
      const fallbackText = `${firstTable?.title || ""} ${firstTable?.subtitle || ""} ${firstTable?.workLocation || ""}`.trim();
      if (fallbackText) {
        if (!code) code = detectDepartmentCode(fallbackText, isBn);
        if (!place) place = detectPlaceName(fallbackText, isBn);
      }
    } catch {
      // ignore
    }
  }

  let fullLabel = "—";
  if (code && place) fullLabel = `(${code}) ${place}`;
  else if (code) fullLabel = `(${code})`;
  else if (place) fullLabel = place;

  return { code, place, fullLabel };
}

/**
 * Extracts dynamic Department + District/Place label for the public Notice Table
 * Department column, e.g. "(BADC) খুলনা", "(BWDB) পাবনা", "(LGED) পাবনা", "(EED) সিরাজগঞ্জ".
 */
export function extractNoticeDepartmentWithPlace(
  title: string,
  tableData?: string | null,
  isBn = true,
): string {
  return extractNoticeDepartmentMeta(title, tableData, isBn).fullLabel;
}

/**
 * Counts how many groups/rows in a Winner notice still do NOT have a winner selected
 * (i.e. winner cell is empty or marked "Lottery Pending").
 * Example: 10 total groups with 5 winners selected => returns 5.
 */
export function getNoticeLotteryPendingCount(tableData?: string | null): number {
  if (!tableData) return 0;
  try {
    const v3Data = parseNoticeTableData(tableData);
    if (!v3Data.tables || v3Data.tables.length === 0) return 0;

    return v3Data.tables.reduce((acc, table) => {
      const { headers, rows } = tableSpecToRowsArray(table);
      if (!Array.isArray(rows) || rows.length === 0) return acc;

      const winnerColIdx = (headers || []).findIndex((h: string) =>
        String(h || "")
          .toUpperCase()
          .replace(/\./g, "")
          .includes("WINNER"),
      );
      if (winnerColIdx === -1) return acc;

      const pendingInTable = rows.filter(
        (r) => Array.isArray(r) && !isSelectedWinnerValue(r[winnerColIdx]),
      ).length;
      return acc + pendingInTable;
    }, 0);
  } catch {
    return 0;
  }
}
