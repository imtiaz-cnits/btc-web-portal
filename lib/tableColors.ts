/**
 * Print-friendly very light pastel colors for tender notice tables.
 * Ensures crisp black text readability in BOTH color displays and black-and-white printouts.
 */

export const DEFAULT_LIGHT_LTM_HEADER_BG = "#dcf4f8";
export const DEFAULT_LIGHT_OTM_HEADER_BG = "#dcfce7";
export const LIGHT_TOTAL_ROW_BG = "#fef9c3";
export const LIGHT_INFO_LABEL_BG = "#fee2e2";
export const LIGHT_WINNER_CELL_BG = "#fef9c3";
export const DATE_BADGE_MAROON_BG = "#f3ccd4";
export const DATE_BADGE_GREEN_BG = "#bbf7d0";

export const LIGHT_HEADER_BG_PRESETS = [
  { hex: "#dcf4f8", name: "Light Cyan" },
  { hex: "#dcfce7", name: "Light Green" },
  { hex: "#d5f5f0", name: "Light Teal" },
  { hex: "#ffedd5", name: "Light Orange" },
  { hex: "#fef9c3", name: "Light Yellow" },
  { hex: "#fee2e2", name: "Light Red" },
  { hex: "#f3e8ff", name: "Light Purple" },
  { hex: "#e8eef5", name: "Light Slate" },
];

export const LIGHT_CELL_BG_PRESETS = [
  { hex: "#ffffff", name: "White" },
  { hex: "#fefce8", name: "Light Yellow" },
  { hex: "#f0fdf4", name: "Light Green" },
  { hex: "#eff6ff", name: "Light Blue" },
  { hex: "#fff1f2", name: "Light Red" },
  { hex: "#faf5ff", name: "Light Purple" },
];

export const WINNER_ROW_BG_PRESETS = [
  { hex: "#ffffff", name: "White (None)", swatchBorder: "#cbd5e1" },
  { hex: "#fef9c3", name: "Light Yellow", swatchBorder: "#eab308" },
  { hex: "#fee2e2", name: "Light Red", swatchBorder: "#ef4444" },
  { hex: "#dcfce7", name: "Light Green", swatchBorder: "#22c55e" },
  { hex: "#dbeafe", name: "Light Blue", swatchBorder: "#3b82f6" },
  { hex: "#f3e8ff", name: "Light Purple", swatchBorder: "#a855f7" },
  { hex: "#ffedd5", name: "Light Orange", swatchBorder: "#f97316" },
];

/**
 * Strips trailing ".00" (or ".000...") after digits anywhere in a string without affecting
 * non-zero decimals (e.g. "19,29,454.11", "99.99%", "3.45 Lac") or times ("05:00 PM").
 */
export function stripPointZeroZero(
  val: string | number | null | undefined,
): string {
  if (val === null || val === undefined) return "";
  return String(val).replace(/(\d)\.00+(?![0-9])/g, "$1");
}

/**
 * Removes any decimal point and fractional digits from plain Taka amounts
 * (e.g. "17,55,862.75" -> "17,55,862", "73434.83" -> "73434", "45,000.00" -> "45,000"),
 * while preserving unit shorthand like "12.5 Lac" or "2.5 Cr" (still stripping ".00" like "03.00 Lac" -> "03 Lac").
 */
export function stripAmountDecimals(
  val: string | number | null | undefined,
): string {
  if (val === null || val === undefined) return "";
  const str = String(val).trim();
  if (!str) return "";
  if (/(?:lac|cr|crore|lakh|লাখ|কোটি)/i.test(str)) {
    return stripPointZeroZero(str);
  }
  return str.replace(/(\d)\.\d*/g, "$1");
}

/**
 * Formats a winner contractor name with 1 word per line while keeping short initials together
 * (using non-breaking spaces so e.g. "S A" or "K R" stay on one line and never wrap).
 * Examples:
 *  - "M/S. Five Brothers Construction" -> "M/S.\nFive\nBrothers\nConstruction"
 *  - "S A Enterprise" -> "S\u00A0A\nEnterprise"
 *  - "K R Enterprise" -> "K\u00A0R\nEnterprise"
 *  - "M/S. S. A. Traders" -> "M/S.\nS.\u00A0A.\nTraders"
 *  - "A & B Construction" -> "A\u00A0&\u00A0B\nConstruction"
 */
export function formatWinnerNameOneWordPerLine(rawName: string): string {
  const words = String(rawName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= 1) return words.join("");

  const isSingleInitial = (token: string) => /^[A-Za-z]\.?$/.test(token);
  const isInitialConnector = (token: string) => token === "&" || token === "/";

  const lines: string[] = [];
  let i = 0;

  while (i < words.length) {
    if (isSingleInitial(words[i])) {
      const group: string[] = [words[i]];
      let j = i + 1;

      while (j < words.length) {
        if (isSingleInitial(words[j])) {
          group.push(words[j]);
          j += 1;
        } else if (
          isInitialConnector(words[j]) &&
          j + 1 < words.length &&
          isSingleInitial(words[j + 1])
        ) {
          group.push(words[j], words[j + 1]);
          j += 2;
        } else {
          break;
        }
      }

      // If only a lone 1-letter initial precedes a short word (e.g. "A Rahman"), keep them together
      if (
        group.length === 1 &&
        j < words.length &&
        group[0].length + 1 + words[j].length <= 14
      ) {
        group.push(words[j]);
        j += 1;
      }

      // Join with non-breaking space (\u00A0) so the visible space never wraps across lines
      lines.push(group.join("\u00A0"));
      i = j;
    } else {
      lines.push(words[i]);
      i += 1;
    }
  }

  return lines.join("\n");
}

// Backward-compatible export used across Quick View, Print, and PDF renderers
export const formatWinnerNameTwoWordsPerLine = formatWinnerNameOneWordPerLine;

function parseColorToRgb(colorStr: string): { r: number; g: number; b: number } | null {
  const clean = colorStr.trim();

  // #RRGGBBAA (8-digit hex with alpha — composite onto white first)
  const hex8 = clean.match(/^#([0-9a-f]{8})$/i);
  if (hex8) {
    const h = hex8[1];
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const a = parseInt(h.slice(6, 8), 16) / 255;
    return {
      r: Math.round(r * a + 255 * (1 - a)),
      g: Math.round(g * a + 255 * (1 - a)),
      b: Math.round(b * a + 255 * (1 - a)),
    };
  }

  // #RRGGBB or #RGB
  const hex6 = clean.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex6) {
    let h = hex6[1];
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  // rgb(...) or rgba(...)
  const rgbMatch = clean.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i
  );
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10);
    const g = parseInt(rgbMatch[2], 10);
    const b = parseInt(rgbMatch[3], 10);
    const a = rgbMatch[4] !== undefined ? Math.min(1, Math.max(0, parseFloat(rgbMatch[4]))) : 1;
    return {
      r: Math.round(r * a + 255 * (1 - a)),
      g: Math.round(g * a + 255 * (1 - a)),
      b: Math.round(b * a + 255 * (1 - a)),
    };
  }

  return null;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Automatically softens dark/saturated saved colors into very light pastel shades
 * so black text always has crisp contrast on screen AND in black-and-white printouts.
 */
export function softenTableColor(
  colorStr?: string | null,
  fallback = DEFAULT_LIGHT_LTM_HEADER_BG,
  minLuminance = 224
): string {
  const raw = (colorStr || "").trim() || fallback;
  const lower = raw.toLowerCase();
  if (lower === "#ffffff" || lower === "#fff" || lower === "white" || lower === "transparent") {
    return "#ffffff";
  }

  const rgb = parseColorToRgb(raw);
  if (!rgb) return fallback;

  const luminance = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
  if (luminance >= minLuminance) {
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  }

  // Blend toward white so final luminance hits ~minLuminance (very light pastel tint)
  const ratio = Math.min(0.86, Math.max(0.55, (minLuminance - luminance) / (255 - luminance)));
  const nr = rgb.r + (255 - rgb.r) * ratio;
  const ng = rgb.g + (255 - rgb.g) * ratio;
  const nb = rgb.b + (255 - rgb.b) * ratio;
  return rgbToHex(nr, ng, nb);
}
