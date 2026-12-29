/**
 * lib/results/value-band-scale.ts — NIGHT1B Task 13. Turn an authored VALUE_BANDS
 * set (KDIGO eGFR, ADA fasting glucose, etc.) into a BandedScale-ready list so the
 * results card and doctor PDF can show WHICH published band a value falls in —
 * even when the lab did not print the bands itself.
 *
 * SAFETY: display only. The band LABEL names the published category/range (e.g.
 * "Diabetes range", "Normal or high (G1)"); the marker reads "your result falls in
 * the range X labels", never "you have X" (T2). Band covers [low, high) — low
 * inclusive, high exclusive — matching the authored VALUE_BANDS semantics, so
 * boundary values (90, 100, 126 …) land in exactly one band.
 */
import { VALUE_BANDS } from "@/content/parameters/value-bands";
import type { DisplayBand } from "@/lib/results/bands";
import { sameUnit } from "@/lib/manual/units";

export interface ValueBandScale {
  bands: DisplayBand[];
  /** Index of the band the value falls in, or -1. */
  activeIndex: number;
  /** The governing body (e.g. "KDIGO", "ADA"), for a compact "Scale: X" caption. */
  source: string | null;
}

/** Compact segment text from numeric bounds (no unit; the marker carries it). */
function boundText(low: number | null, high: number | null): string {
  if (low === null && high !== null) return `under ${high}`;
  if (low !== null && high === null) return `${low}+`;
  if (low !== null && high !== null) return `${low}–${high}`;
  return "";
}

/**
 * Build the authored-band scale for a canonical parameter + value, or null when
 * the parameter has no VALUE_BANDS or the value is not a usable number. Bands are
 * ordered ascending by value (low→high, left→right).
 *
 * `onlyUnit` (hand-entered values): the scale is returned only when that unit is
 * the scale's own unit, so a value in mmol/L is never placed on a mg/dL scale.
 */
export function valueBandScale(
  canonical: string,
  value: number,
  onlyUnit?: string,
): ValueBandScale | null {
  const sets = VALUE_BANDS[canonical];
  if (!sets || sets.length === 0) return null;
  if (!Number.isFinite(value)) return null;
  // eGFR is often typed without the body-surface suffix.
  const bare = (u: string) => u.replace(/\/1\.73\s*m(²|2)/i, "");
  if (
    onlyUnit !== undefined &&
    !sets.every((s) => s.bands.every((b) => sameUnit(bare(b.unit), bare(onlyUnit))))
  ) {
    return null;
  }

  const raw = sets
    .flatMap((s) => s.bands)
    .map((b) => ({ label: b.label, low: b.low, high: b.high, source: b.source?.body ?? null }))
    .sort((a, b) => (a.low ?? -Infinity) - (b.low ?? -Infinity));

  const bands: DisplayBand[] = raw.map((b) => ({ label: b.label, text: boundText(b.low, b.high) }));

  let activeIndex = -1;
  for (let i = 0; i < raw.length; i++) {
    const { low, high } = raw[i];
    const okLow = low === null || value >= low;
    const okHigh = high === null || value < high; // [low, high)
    if (okLow && okHigh) {
      activeIndex = i;
      break;
    }
  }

  return { bands, activeIndex, source: raw[0]?.source ?? null };
}
