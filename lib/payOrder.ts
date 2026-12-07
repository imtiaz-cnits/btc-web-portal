export const DEFAULT_PAY_ORDER_OPTIONS = [
  "Executive Engineer, Pabna PWD Division, Pabna",
  "Executive Engineer, LGED, Pabna",
  "Executive Engineer, RHD, Pabna",
  "Executive Engineer, BADC, Pabna",
  "Executive Engineer, BWDB, Pabna",
  "Pabna Pourashava, Pabna",
  "Executive Engineer, EED, Pabna",
  "Executive Engineer, HED, Pabna",
  "Executive Engineer, DPHE, Pabna",
  "Chief Executive Officer, Zilla Parishad, Pabna",
];

const PLACE_DETECTORS: Array<{ regex: RegExp; en: string }> = [
  { regex: /পাবনা|pabna/i, en: "Pabna" },
  { regex: /সিরাজগঞ্জ|sirajganj/i, en: "Sirajganj" },
  { regex: /নাটোর|natore/i, en: "Natore" },
  { regex: /রাজশাহী|rajshahi/i, en: "Rajshahi" },
  { regex: /বগুড়া|বগুড়া|bogura|bogra/i, en: "Bogura" },
  { regex: /কুষ্টিয়া|কুষ্টিয়া|kushtia/i, en: "Kushtia" },
  { regex: /ফরিদপুর|faridpur/i, en: "Faridpur" },
  { regex: /ঈশ্বরদী|ishwardi/i, en: "Ishwardi, Pabna" },
  { regex: /সুজানগর|sujanagar/i, en: "Sujanagar, Pabna" },
  { regex: /চাটমোহর|chatmohar/i, en: "Chatmohar, Pabna" },
  { regex: /বেড়া|বেড়া|bera/i, en: "Bera, Pabna" },
  { regex: /ভাঙ্গুড়া|ভাঙ্গুড়া|ভাঙ্গুরা|bhangura/i, en: "Bhangura, Pabna" },
  { regex: /আটঘরিয়া|আটঘরিয়া|atgharia/i, en: "Atgharia, Pabna" },
  { regex: /সাঁথিয়া|সাঁথিয়া|সাথিয়া|সাথিয়া|santhia/i, en: "Santhia, Pabna" },
  { regex: /ঢাকা|dhaka/i, en: "Dhaka" },
];

const DEPARTMENT_DETECTORS: Array<{
  code: string;
  regex: RegExp;
  format: (place: string, source: string) => string;
}> = [
  {
    code: "PWD",
    regex: /(^|[^A-Z0-9])PWD([^A-Z0-9]|$)|গণপূর্ত/i,
    format: (place, source) => {
      const isEm = /ইলেকট্রিক্যাল|ইলেক্ট্রিক্যাল|electrical|e\/m|\bem\b/i.test(source);
      return isEm
        ? `Executive Engineer, ${place} PWD E/M Division, ${place}`
        : `Executive Engineer, ${place} PWD Division, ${place}`;
    },
  },
  {
    code: "LGED",
    regex: /(^|[^A-Z0-9])LGED([^A-Z0-9]|$)|স্থানীয় সরকার প্রকৌশল|স্থানীয় সরকার প্রকৌশল|এল[\s,\.]*জি[\s,\.]*ই[\s,\.]*ডি/i,
    format: (place) => `Executive Engineer, LGED, ${place}`,
  },
  {
    code: "RHD",
    regex: /(^|[^A-Z0-9])RHD([^A-Z0-9]|$)|সড়ক ও জনপথ|সড়ক ও জনপথ|আর[\s,\.]*এইচ[\s,\.]*ডি/i,
    format: (place) => `Executive Engineer, RHD, ${place}`,
  },
  {
    code: "BADC",
    regex: /(^|[^A-Z0-9])BADC([^A-Z0-9]|$)|বিএডিসি|কৃষি উন্নয়ন কর্পোরেশন|কৃষি উন্নয়ন কর্পোরেশন/i,
    format: (place) => `Executive Engineer, BADC, ${place}`,
  },
  {
    code: "BWDB",
    regex: /(^|[^A-Z0-9])BWDB([^A-Z0-9]|$)|পানি উন্নয়ন বোর্ড|পানি উন্নয়ন বোর্ড/i,
    format: (place) => `Executive Engineer, BWDB, ${place}`,
  },
  {
    code: "EED",
    regex: /(^|[^A-Z0-9])EED([^A-Z0-9]|$)|শিক্ষা প্রকৌশল/i,
    format: (place) => `Executive Engineer, EED, ${place}`,
  },
  {
    code: "HED",
    regex: /(^|[^A-Z0-9])HED([^A-Z0-9]|$)|স্বাস্থ্য প্রকৌশল/i,
    format: (place) => `Executive Engineer, HED, ${place}`,
  },
  {
    code: "DPHE",
    regex: /(^|[^A-Z0-9])DPHE([^A-Z0-9]|$)|জনস্বাস্থ্য প্রকৌশল/i,
    format: (place) => `Executive Engineer, DPHE, ${place}`,
  },
  {
    code: "ZILLA_PARISHAD",
    regex: /জেলা পরিষদ|zilla\s*parishad/i,
    format: (place) => `Chief Executive Officer, Zilla Parishad, ${place}`,
  },
  {
    code: "POURASHAVA",
    regex: /পৌরসভা|pourashava|municipality/i,
    format: (place) => {
      const base = place.split(",")[0].trim();
      return place.includes(",")
        ? `${base} Pourashava, ${place.split(",")[1].trim()}`
        : `${base} Pourashava, ${base}`;
    },
  },
];

/**
 * Dynamically resolves BD/PAY ORDER TO:
 * 1. Returns explicit non-empty value (unless it is literally "N/A").
 * 2. Matches custom saved options if provided.
 * 3. Dynamically derives the authority from office name / notice title / subtitle (PWD, LGED, RHD, BADC, BWDB, EED, HED, DPHE, Zilla Parishad, Pourashava).
 * 4. Falls back cleanly to office name / title instead of "N/A".
 */
export function resolveDynamicPayOrderTo(
  explicitPayOrder?: string | null,
  sources: Array<string | null | undefined> = [],
  customOptions: string[] = [],
): string {
  const cleaned = (explicitPayOrder || "").trim();
  if (cleaned && cleaned.toUpperCase() !== "N/A") {
    return cleaned;
  }

  const combined = sources
    .map((s) => (s || "").trim())
    .filter(Boolean)
    .join(" ");

  if (!combined) return "N/A";

  let detectedPlace = "Pabna";
  for (const p of PLACE_DETECTORS) {
    if (p.regex.test(combined)) {
      detectedPlace = p.en;
      break;
    }
  }

  for (const dept of DEPARTMENT_DETECTORS) {
    if (dept.regex.test(combined)) {
      if (customOptions.length > 0 && dept.code.length <= 4) {
        const codeRegex = new RegExp(`(^|[^A-Z0-9])${dept.code}([^A-Z0-9]|$)`, "i");
        const matchedCustom = customOptions.find((opt) => codeRegex.test(opt));
        if (matchedCustom) return matchedCustom;
      }
      return dept.format(detectedPlace, combined);
    }
  }

  const firstSource = sources.map((s) => (s || "").trim()).find(Boolean);
  return firstSource || "N/A";
}
