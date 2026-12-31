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

/**
 * FIX-1 ROOT CAUSE: parseDisplayBands already returns every named band, and
 * ParameterCard already rendered them — but only as a flat text list, with no
 * indication of WHICH band the reader's own value falls in. A user at HbA1c 6.9%
 * saw "Normal · Prediabetes · Diabetes" but nothing tying 6.9% to the Diabetes
 * band. This helper parses the human-readable bound text back into numeric
 * bounds so a banded scale can mark the value on the correct segment.
 *
 * Bounds are read from the display `text` produced by formatBound():
 *   "under 200" / "200 or under" → max only
 *   "over 40"   / "40 and above" → min only
 *   "200–239"                     → min + max
 * First-match order resolves boundary overlaps (bands are printed low→high).
 */
export function bandBounds(text: string): { min: number | null; max: number | null } {
  let m: RegExpMatchArray | null;
  if ((m = text.match(/^under\s+([\d.]+)/i))) return { min: null, max: Number(m[1]) };
  if ((m = text.match(/^([\d.]+)\s+or under/i))) return { min: null, max: Number(m[1]) };
  if ((m = text.match(/^over\s+([\d.]+)/i))) return { min: Number(m[1]), max: null };
  if ((m = text.match(/^([\d.]+)\s+and above/i))) return { min: Number(m[1]), max: null };
  if ((m = text.match(/^([\d.]+)\s*[–-]\s*([\d.]+)/))) return { min: Number(m[1]), max: Number(m[2]) };
  return { min: null, max: null };
}

/** Index of the band the value falls in, or -1 if none matches. */
export function bandIndexForValue(bands: DisplayBand[], value: number): number {
  if (!Number.isFinite(value)) return -1;
  for (let i = 0; i < bands.length; i++) {
    const { min, max } = bandBounds(bands[i].text);
    if (min === null && max === null) continue;
    const okMin = min === null || value >= min;
    // "under X" is exclusive; a closed "X–Y" band is inclusive of Y.
    const okMax = max === null || (min === null ? value < max : value <= max);
    if (okMin && okMax) return i;
  }
  return -1;
}

/**
 * 31 Dec 2026 — the lab's named middle band for an out-of-range value. A lab that
 * prints "Low risk < 1.0 · Average risk 1.0–3.0 · High risk > 3.0" means 2.4 is
 * "Average risk", not "high": our desirable cut-off (1.0) made it look high.
 * Returns the band label when the value sits in a band that has another band
 * further out in the same direction; null otherwise (the flag stays as it is).
 */
export function middleBandFor(
  flag: string,
  value: number,
  refText: string | null | undefined,
): string | null {
  if (flag !== "high" && flag !== "low") return null;
  const bands = parseDisplayBands(refText);
  if (bands.length < 3 || !Number.isFinite(value)) return null;
  const idx = bandIndexForValue(bands, value);
  if (idx < 0) return null;
  const mine = bandBounds(bands[idx].text);
  const others = bands.filter((_, i) => i !== idx).map((b) => bandBounds(b.text));
  const further =
    flag === "high"
      ? others.some((o) => o.min !== null && mine.max !== null && o.min >= mine.max)
      : others.some((o) => o.max !== null && mine.min !== null && o.max <= mine.min);
  return further ? bands[idx].label : null;
}
