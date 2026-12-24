export function parseDateSafe(dateInput: Date | string | null | undefined): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  const trimmed = String(dateInput).trim();
  if (!trimmed) return null;

  // Handle DD-MM-YYYY or DD-MM-YYYY HH:mm or DD-MM-YYYY hh:mm AM/PM (common Bangladesh / Flatpickr format)
  const dmyMatch = trimmed.match(
    /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i,
  );
  if (dmyMatch) {
    const [_, d, m, y, hStr, minStr, secStr, ampm] = dmyMatch;
    let hours = hStr ? parseInt(hStr, 10) : 0;
    const minutes = minStr ? parseInt(minStr, 10) : 0;
    const seconds = secStr ? parseInt(secStr, 10) : 0;
    if (ampm) {
      const upper = ampm.toUpperCase();
      if (upper === "PM" && hours < 12) hours += 12;
      else if (upper === "AM" && hours === 12) hours = 0;
    }
    const result = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10), hours, minutes, seconds);
    return isNaN(result.getTime()) ? null : result;
  }

  // Standard Date parse (for ISO strings like 2026-11-02T12:00:00.000Z or standard formats)
  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function getEndOfDayDhaka(dateInput: Date | string | null | undefined): Date | null {
  if (!dateInput) return null;
  const date = parseDateSafe(dateInput);
  if (!date || isNaN(date.getTime())) return null;

  // Extract YYYY-MM-DD in Asia/Dhaka timezone
  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  };
  const dhakaDateStr = new Intl.DateTimeFormat("en-CA", formatOptions).format(date);
  const [year, month, day] = dhakaDateStr.split("-").map(Number);

  // Return a Date representing 23:59:59.999 in Dhaka (UTC+6)
  // 23:59:59.999 Dhaka time is 17:59:59.999 UTC of that day.
  return new Date(Date.UTC(year, month - 1, day, 17, 59, 59, 999));
}

/**
 * Parses a Last Submission Date input, preserving any user-edited time
 * and defaulting to 05:00 PM (17:00) Asia/Dhaka when only a date (or midnight/23:59 sentinel) is given.
 */
export function parseLastSubmissionDateDhaka(
  dateInput: Date | string | null | undefined,
): Date | null {
  if (!dateInput) return null;
  const rawStr = typeof dateInput === "string" ? dateInput.trim() : "";

  // Explicit DD-MM-YYYY [hh:mm AM/PM] string -> interpret strictly in Asia/Dhaka (UTC+6)
  if (rawStr) {
    const dmyMatch = rawStr.match(
      /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i,
    );
    if (dmyMatch) {
      const day = parseInt(dmyMatch[1], 10);
      const month = parseInt(dmyMatch[2], 10);
      const year = parseInt(dmyMatch[3], 10);
      let hours = 17; // default 05:00 PM Dhaka
      let minutes = 0;
      if (dmyMatch[4] !== undefined && dmyMatch[5] !== undefined) {
        hours = parseInt(dmyMatch[4], 10);
        minutes = parseInt(dmyMatch[5], 10);
        const ampm = (dmyMatch[7] || "").toUpperCase();
        if (ampm === "PM" && hours < 12) hours += 12;
        else if (ampm === "AM" && hours === 12) hours = 0;
      }
      // Convert Asia/Dhaka (UTC+6) to UTC timestamp
      return new Date(Date.UTC(year, month - 1, day, hours - 6, minutes, 0, 0));
    }
  }

  const parsed = parseDateSafe(dateInput);
  if (!parsed || isNaN(parsed.getTime())) return null;

  // Check Dhaka time; if legacy midnight (00:00) or end-of-day (23:59), normalize to 05:00 PM Dhaka (11:00 UTC)
  const dhakaDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
  const [year, month, day] = dhakaDateStr.split("-").map(Number);

  const dhakaTimeParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(parsed)
    .split(":");
  const dhakaHour = parseInt(dhakaTimeParts[0], 10) % 24;
  const dhakaMin = parseInt(dhakaTimeParts[1], 10);

  if ((dhakaHour === 0 && dhakaMin === 0) || (dhakaHour === 23 && dhakaMin === 59)) {
    return new Date(Date.UTC(year, month - 1, day, 17 - 6, 0, 0, 0));
  }

  return parsed;
}

export function formatDateDhaka(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "N/A";
  const date = parseDateSafe(dateInput);
  if (!date || isNaN(date.getTime())) return "N/A";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date).replace(/\//g, "-");
}

/**
 * Computes dynamic Bangladesh Fiscal Year (অর্থবছর), starting from July (Jun/Jul boundary):
 * e.g. July 2026 – June 2027 -> "2026-2027"; July 2027 – June 2028 -> "2027-2028".
 */
export function getDynamicFiscalYear(dateInput?: Date | string | null): string {
  const parsed = dateInput ? parseDateSafe(dateInput) : null;
  const targetDate = parsed && !isNaN(parsed.getTime()) ? parsed : new Date();

  let year: number;
  let month: number;
  try {
    const dhakaStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(targetDate);
    const [y, m] = dhakaStr.split("-").map(Number);
    year = y;
    month = m; // 1..12
  } catch {
    year = targetDate.getFullYear();
    month = targetDate.getMonth() + 1;
  }

  // Bangladesh Fiscal Year runs July 1 to June 30
  if (month >= 7) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
}

/**
 * Normalizes any stored notice year ("2026", "2025-2026", null) into Bangladesh Fiscal Year format ("YYYY-YYYY").
 */
export function normalizeFiscalYear(
  yearInput?: string | null,
  referenceDate?: Date | string | null
): string {
  const raw = (yearInput || "").trim();
  const fyMatch = raw.match(/^(\d{4})\s*[-–/]\s*(\d{2,4})$/);
  if (fyMatch) {
    const startYear = parseInt(fyMatch[1], 10);
    const rawEnd = fyMatch[2];
    const endYear = rawEnd.length === 2 ? Math.floor(startYear / 100) * 100 + parseInt(rawEnd, 10) : parseInt(rawEnd, 10);
    return `${startYear}-${endYear}`;
  }

  // Legacy single 4-digit year (e.g. "2026"): derive exact fiscal year from referenceDate if available in same year
  const singleYearMatch = raw.match(/^(\d{4})$/);
  if (singleYearMatch) {
    const y = parseInt(singleYearMatch[1], 10);
    if (referenceDate) {
      const refParsed = parseDateSafe(referenceDate);
      if (refParsed && !isNaN(refParsed.getTime())) {
        const refFy = getDynamicFiscalYear(refParsed);
        if (refFy.includes(String(y))) {
          return refFy;
        }
      }
    }
    return `${y}-${y + 1}`;
  }

  return getDynamicFiscalYear(referenceDate);
}

/**
 * Dynamically generates Bangladesh Fiscal Year options (e.g. "2024-2025", "2025-2026", "2026-2027", "2027-2028").
 * Automatically rolls forward every July 1 without manual updates.
 */
export function getFiscalYearOptions(
  currentDate?: Date | string | null,
  extraYears: Array<string | null | undefined> = []
): Array<{ value: string; label: string }> {
  const currentFy = getDynamicFiscalYear(currentDate);
  const currentStart = parseInt(currentFy.split("-")[0], 10) || new Date().getFullYear();

  const startMin = Math.min(2024, currentStart - 2);
  const startMax = currentStart + 5;

  const yearSet = new Set<string>();
  for (let y = startMin; y <= startMax; y++) {
    yearSet.add(`${y}-${y + 1}`);
  }

  extraYears.forEach((raw) => {
    if (!raw) return;
    const normalized = normalizeFiscalYear(raw);
    if (normalized) yearSet.add(normalized);
  });

  return Array.from(yearSet)
    .sort((a, b) => {
      const startA = parseInt(a.split("-")[0], 10) || 0;
      const startB = parseInt(b.split("-")[0], 10) || 0;
      return startA - startB;
    })
    .map((fy) => ({ value: fy, label: fy }));
}

export function isDateBeforeDhaka(dateA: Date | string, dateB: Date | string): boolean {
  const dA = parseDateSafe(dateA);
  const dB = parseDateSafe(dateB);
  if (!dA || !dB || isNaN(dA.getTime()) || isNaN(dB.getTime())) return false;

  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  };
  const strA = new Intl.DateTimeFormat("en-CA", formatOptions).format(dA);
  const strB = new Intl.DateTimeFormat("en-CA", formatOptions).format(dB);

  return strA < strB;
}

export function isNoticeExpired(lastDate: Date | string | null | undefined, now?: Date | string): boolean {
  if (!lastDate) return false;
  const ld = parseDateSafe(lastDate);
  if (!ld || isNaN(ld.getTime())) return false;

  const nowDate = now ? (parseDateSafe(now) || new Date()) : new Date();

  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  };
  const todayStr = new Intl.DateTimeFormat("en-CA", formatOptions).format(nowDate);
  const lastDateStr = new Intl.DateTimeFormat("en-CA", formatOptions).format(ld);

  return todayStr > lastDateStr;
}

function getDhakaDayKey(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "";
  const d = parseDateSafe(dateInput);
  if (!d || isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function getTimeSafe(dateInput: Date | string | null | undefined): number {
  if (!dateInput) return 0;
  const d = parseDateSafe(dateInput);
  return d && !isNaN(d.getTime()) ? d.getTime() : 0;
}

function getSortBucket(category: string): number {
  if (category === "LOTTERY_RESULT") return 3;
  if (category === "LOTTERY_PENDING") return 2;
  return 1;
}

export function sortNoticesByDates<
  T extends {
    publishDate?: Date | string | null;
    lastDate?: Date | string | null;
    lotteryDate?: Date | string | null;
    createdAt?: Date | string | null;
    updatedAt?: Date | string | null;
    category?: string | null;
  },
>(notices: T[], getCategory?: (item: T) => string): T[] {
  return [...notices].sort((a, b) => {
    const catA = (getCategory ? getCategory(a) : a.category || "").toUpperCase();
    const catB = (getCategory ? getCategory(b) : b.category || "").toUpperCase();

    // Ensure strict weak ordering across mixed categories so TimSort never corrupts Winner order
    const bucketA = getSortBucket(catA);
    const bucketB = getSortBucket(catB);
    if (bucketA !== bucketB) {
      return bucketA - bucketB;
    }

    const pubDayA = getDhakaDayKey(a.publishDate || a.createdAt);
    const pubDayB = getDhakaDayKey(b.publishDate || b.createdAt);
    const lastDayA = getDhakaDayKey(a.lastDate);
    const lastDayB = getDhakaDayKey(b.lastDate);
    const lotDayA = getDhakaDayKey(a.lotteryDate);
    const lotDayB = getDhakaDayKey(b.lotteryDate);

    // Lottery Result ONLY: newest/current winner notices always on top
    // (latest lotteryDate day first, then most recently published/updated winner first)
    if (catA === "LOTTERY_RESULT" && catB === "LOTTERY_RESULT") {
      const effectiveLotDayA = lotDayA || getDhakaDayKey(a.updatedAt || a.createdAt);
      const effectiveLotDayB = lotDayB || getDhakaDayKey(b.updatedAt || b.createdAt);
      if (effectiveLotDayA !== effectiveLotDayB) {
        return effectiveLotDayB.localeCompare(effectiveLotDayA);
      }
      const updatedTimeA = getTimeSafe(a.updatedAt || a.createdAt);
      const updatedTimeB = getTimeSafe(b.updatedAt || b.createdAt);
      if (updatedTimeB !== updatedTimeA) return updatedTimeB - updatedTimeA;
      const createdTimeA = getTimeSafe(a.createdAt);
      const createdTimeB = getTimeSafe(b.createdAt);
      if (createdTimeB !== createdTimeA) return createdTimeB - createdTimeA;
      if (lastDayA !== lastDayB) return lastDayB.localeCompare(lastDayA);
      return pubDayB.localeCompare(pubDayA);
    }

    // Lottery Pending: oldest lastDate first on top, recent lastDate below
    if (catA === "LOTTERY_PENDING" && catB === "LOTTERY_PENDING") {
      if (lastDayA !== lastDayB) {
        if (!lastDayA) return 1;
        if (!lastDayB) return -1;
        return lastDayA.localeCompare(lastDayB);
      }
      if (pubDayA !== pubDayB) return pubDayA.localeCompare(pubDayB);
      return getTimeSafe(a.createdAt) - getTimeSafe(b.createdAt);
    }

    // Live LTM / Live OTM: earliest lastDate (by year, month, day) on top, later dates/months below
    // (e.g. 23-11-2026 -> 26-11-2026 -> 29-11-2026 -> 30-11-2026 -> 01-12-2026);
    // for same lastDate, newest publishDate comes first
    if (lastDayA !== lastDayB) {
      if (!lastDayA) return 1;
      if (!lastDayB) return -1;
      return lastDayA.localeCompare(lastDayB);
    }
    if (pubDayA !== pubDayB) {
      return pubDayB.localeCompare(pubDayA);
    }

    const pubTimeA = getTimeSafe(a.publishDate || a.createdAt);
    const pubTimeB = getTimeSafe(b.publishDate || b.createdAt);
    if (pubTimeB !== pubTimeA) return pubTimeB - pubTimeA;

    return getTimeSafe(b.createdAt) - getTimeSafe(a.createdAt);
  });
}
