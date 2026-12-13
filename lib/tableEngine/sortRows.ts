export function sortRowsByTenderIdAsc(
  rows: string[][],
  headers: string[],
): string[][] {
  if (!Array.isArray(rows) || rows.length <= 1 || !Array.isArray(headers)) {
    return rows;
  }

  const tenderIdColIdx = headers.findIndex((h: string) => {
    const norm = (h || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return norm === "tenderid" || norm.includes("tenderid");
  });

  if (tenderIdColIdx === -1) {
    return rows;
  }

  const slColIdx = headers.findIndex((h: string) => {
    const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
    return norm === "slno" || norm === "sl no" || norm === "sl";
  });

  const toAsciiDigits = (str: string) =>
    str.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

  const extractSortKey = (val: string) => {
    const cleaned = toAsciiDigits(String(val ?? "")).trim();
    if (!cleaned || cleaned.toUpperCase() === "N/A") {
      return { empty: true, num: Infinity, text: "" };
    }
    const numericOnly = cleaned.replace(/,/g, "");
    if (/^\d+(\.\d+)?$/.test(numericOnly)) {
      return { empty: false, num: Number(numericOnly), text: numericOnly };
    }
    return { empty: false, num: NaN, text: cleaned };
  };

  const sorted = [...rows].sort((rowA, rowB) => {
    const a = extractSortKey(rowA?.[tenderIdColIdx] ?? "");
    const b = extractSortKey(rowB?.[tenderIdColIdx] ?? "");

    if (a.empty && b.empty) return 0;
    if (a.empty) return 1;
    if (b.empty) return -1;

    if (!isNaN(a.num) && !isNaN(b.num)) {
      return a.num - b.num;
    }

    return a.text.localeCompare(b.text, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

  if (slColIdx !== -1) {
    return sorted.map((row, idx) => {
      const copy = [...row];
      copy[slColIdx] = String(idx + 1);
      return copy;
    });
  }

  return sorted;
}

export function sortPairedRowsByTenderIdAsc<T extends { row: string[] }>(
  items: T[],
  headers: string[],
): T[] {
  if (!Array.isArray(items) || items.length <= 1 || !Array.isArray(headers)) {
    return items;
  }

  const tenderIdColIdx = headers.findIndex((h: string) => {
    const norm = (h || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return norm === "tenderid" || norm.includes("tenderid");
  });

  if (tenderIdColIdx === -1) {
    return items;
  }

  const slColIdx = headers.findIndex((h: string) => {
    const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
    return norm === "slno" || norm === "sl no" || norm === "sl";
  });

  const toAsciiDigits = (str: string) =>
    str.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

  const extractSortKey = (val: string) => {
    const cleaned = toAsciiDigits(String(val ?? "")).trim();
    if (!cleaned || cleaned.toUpperCase() === "N/A") {
      return { empty: true, num: Infinity, text: "" };
    }
    const numericOnly = cleaned.replace(/,/g, "");
    if (/^\d+(\.\d+)?$/.test(numericOnly)) {
      return { empty: false, num: Number(numericOnly), text: numericOnly };
    }
    return { empty: false, num: NaN, text: cleaned };
  };

  const sorted = [...items].sort((itemA, itemB) => {
    const a = extractSortKey(itemA.row?.[tenderIdColIdx] ?? "");
    const b = extractSortKey(itemB.row?.[tenderIdColIdx] ?? "");

    if (a.empty && b.empty) return 0;
    if (a.empty) return 1;
    if (b.empty) return -1;

    if (!isNaN(a.num) && !isNaN(b.num)) {
      return a.num - b.num;
    }

    return a.text.localeCompare(b.text, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

  if (slColIdx !== -1) {
    return sorted.map((item, idx) => {
      const copy = [...item.row];
      copy[slColIdx] = String(idx + 1);
      return { ...item, row: copy };
    });
  }

  return sorted;
}

export const PENDING_WINNER_LABEL = "Lottery Pending";

export function isSelectedWinnerValue(val?: string | null): boolean {
  const trimmed = String(val ?? "").trim();
  if (!trimmed) return false;
  const normalized = trimmed.toLowerCase().replace(/\s+/g, " ");
  return normalized !== "lottery pending";
}

/**
 * For Winner / Lottery Result notices:
 * Keeps ALL groups visible, places groups with selected winners at the TOP (sorted by Tender ID asc),
 * and places remaining unselected groups BELOW (sorted by Tender ID asc) so they display "Lottery Pending".
 */
export function sortWinnerPairedRowsFirst<T extends { row: string[] }>(
  items: T[],
  headers: string[],
  winnerColIdx: number,
): T[] {
  if (!Array.isArray(items) || items.length <= 1 || winnerColIdx === -1) {
    return sortPairedRowsByTenderIdAsc(items, headers);
  }

  const selected = items.filter((item) =>
    isSelectedWinnerValue(item.row?.[winnerColIdx]),
  );
  const pending = items.filter(
    (item) => !isSelectedWinnerValue(item.row?.[winnerColIdx]),
  );

  const sortedSelected = sortPairedRowsByTenderIdAsc(selected, headers);
  const sortedPending = sortPairedRowsByTenderIdAsc(pending, headers);
  const combined = [...sortedSelected, ...sortedPending];

  const slColIdx = headers.findIndex((h: string) => {
    const norm = (h || "").toLowerCase().replace(/\./g, "").trim();
    return norm === "slno" || norm === "sl no" || norm === "sl";
  });

  if (slColIdx !== -1) {
    return combined.map((item, idx) => {
      const copy = [...item.row];
      copy[slColIdx] = String(idx + 1);
      return { ...item, row: copy };
    });
  }

  return combined;
}
