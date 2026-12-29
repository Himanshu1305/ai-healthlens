import { RANGE_TEXT } from "@/content/i18n/range-text";

/** "… [AHA, 2003]" → "…" (the citation is shown on its own line). */
export function stripRangeCitation(rangeFact: string): string {
  return rangeFact.replace(/\s*\[[^\]]*\]\s*$/, "");
}

/**
 * The range fact in the page's language, or null when we have no native
 * version (the caller then shows the English fact as before).
 */
export function nativeRangeText(lang: string, rangeFact: string): string | null {
  if (!rangeFact) return null;
  return RANGE_TEXT[lang]?.[stripRangeCitation(rangeFact)] ?? null;
}

/**
 * Split text into plain parts and number/unit runs, so RTL pages can keep each
 * run (e.g. "<1.0 mg/L") left-to-right while the words flow right-to-left.
 */
export function splitLtrRuns(text: string): Array<{ ltr: boolean; text: string }> {
  const re = /[<>≤≥]?\d[0-9A-Za-zµ%×^/.,:–\-²³ ]*(?:\([0-9A-Za-zµ%×^/.,:–\-<>≤≥ ]*\))?/g;
  const out: Array<{ ltr: boolean; text: string }> = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    const run = m[0].replace(/\s+$/, "");
    if (i > last) out.push({ ltr: false, text: text.slice(last, i) });
    out.push({ ltr: true, text: run });
    last = i + run.length;
  }
  if (last < text.length) out.push({ ltr: false, text: text.slice(last) });
  return out;
}
