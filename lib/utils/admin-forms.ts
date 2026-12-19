/** Pure helpers for turning HTML form input into database values. */

export function slugify(input: string): string {
  return input
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** Rupees typed by an admin (e.g. "499.50") to integer paise; null when blank or invalid. */
export function rupeesToPaise(input: unknown): number | null {
  if (input === null || input === undefined) return null;
  const s = String(input).trim().replace(/,/g, "");
  if (s === "" || !/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export function paiseToRupeesInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "";
  return Number.isInteger(paise / 100) ? String(paise / 100) : (paise / 100).toFixed(2);
}

/** Textarea with one item per line to a trimmed, de-duplicated, length-capped array. */
export function parseLines(input: unknown, maxItems = 20, maxLen = 200): string[] {
  const out: string[] = [];
  for (const line of String(input ?? "").split(/\r?\n/)) {
    const t = line.trim().slice(0, maxLen);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= maxItems) break;
  }
  return out;
}

/** "" -> null so optional uuid/text columns store NULL rather than an empty string. */
export const blankToNull = (v: unknown): string | null => {
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
};

/** <input type="datetime-local"> (no timezone, entered in IST by the admin) to an ISO instant. */
export function localDateTimeToIso(input: unknown, utcOffsetMinutes = 330): string | null {
  const s = blankToNull(input);
  if (!s || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return null;
  const t = Date.parse(`${s}:00Z`);
  return Number.isNaN(t) ? null : new Date(t - utcOffsetMinutes * 60_000).toISOString();
}

export function isoToLocalDateTime(iso: string | null | undefined, utcOffsetMinutes = 330): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  return Number.isNaN(t) ? "" : new Date(t + utcOffsetMinutes * 60_000).toISOString().slice(0, 16);
}

export const checkbox = (v: unknown) => v === "on" || v === "true" || v === "1";
