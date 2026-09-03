/**
 * lib/results/bands.ts — turn the stored `ref_text` (the verbatim printed range)
 * into a list of display bands for the results page (RANGES Phase 3).
 *
 * The desirable band already drives ref_low/ref_high (and the flag). This parser
 * is DISPLAY-ONLY: it splits the printed text into its named bands so the reader
 * sees every threshold ("Desirable: under 200 · Borderline: 200–239 · High: 240
 * and above"). It never affects flagging and never invents a band — it only
 * reformats what the lab printed. A single-band text returns [] (the ValueLine
 * already shows a simple range).
 */
export interface DisplayBand {
  label: string;
  text: string;
}

function normalize(s: string): string {
  return s
    .replace(/[–—]/g, "-")
    .replace(/>\s*\/\s*=/g, ">=")
    .replace(/<\s*\/\s*=/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=");
}

/** Human-readable bound: "< 200" → "under 200", ">= 240" → "240 and above". */
function formatBound(b: string): string {
  const t = b.trim();
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^<\s*=\s*(\d[\d.]*)/))) return `${m[1]} or under`;
  if ((m = t.match(/^<\s*(\d[\d.]*)/))) return `under ${m[1]}`;
  if ((m = t.match(/^>\s*=\s*(\d[\d.]*)/))) return `${m[1]} and above`;
  if ((m = t.match(/^>\s*(\d[\d.]*)/))) return `over ${m[1]}`;
  if ((m = t.match(/^(\d[\d.]*)\s*-\s*(\d[\d.]*)/))) return `${m[1]}–${m[2]}`;
  return t;
}

const UNIT_FRAG = /\b(mg|dl|ml|ng|pg|iu|miu|mmol|umol|µmol|g|u|l|cumm|cells|lakhs|millions|ratio|fl|nmol)\b/gi;

/** The label for a band: prefer a parenthetical ("Low (desirable)" → "Desirable"). */
function cleanLabel(raw: string): string {
  const paren = raw.match(/\(([^)]+)\)/);
  let label = paren ? paren[1] : raw.replace(/\([^)]*\)/g, "");
  label = label
    .replace(/[:,;]/g, " ")
    .replace(UNIT_FRAG, "")
    .replace(/[/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!label) return "";
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Parse the printed range text into its named bands. Returns [] for a simple
 * single-band range (nothing extra to show beyond the ValueLine).
 */
export function parseDisplayBands(refText: string | null | undefined): DisplayBand[] {
  if (!refText || !refText.trim()) return [];
  const norm = normalize(refText);
  const boundRe = /(<=?\s*\d+(?:\.\d+)?|>=?\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?)/g;
  const bands: DisplayBand[] = [];
  let prevEnd = 0;
  let m: RegExpExecArray | null;
  while ((m = boundRe.exec(norm)) !== null) {
    const label = cleanLabel(norm.slice(prevEnd, m.index));
    if (label) bands.push({ label, text: formatBound(m[0]) });
    prevEnd = m.index + m[0].length;
  }
  return bands.length >= 2 ? bands : [];
}
