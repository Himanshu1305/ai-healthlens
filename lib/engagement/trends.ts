/**
 * lib/engagement/trends.ts — truthful, positive surfacing of genuine progress.
 *
 * When a previously out-of-range value has moved back toward or into range, we
 * surface it calmly. This is inherently motivating BECAUSE it is true — progress
 * is never manufactured, and nothing is surfaced unless the data supports it.
 *
 * Pure.
 */
export interface Reading {
  value: number;
  dateISO: string;
  refLow: number;
  refHigh: number;
}

function inRange(v: number, lo: number, hi: number): boolean {
  return v >= lo && v <= hi;
}

/** How far a value sits outside its range (0 if inside). */
function distanceOutside(v: number, lo: number, hi: number): number {
  if (v < lo) return lo - v;
  if (v > hi) return v - hi;
  return 0;
}

export interface Improvement {
  from: number;
  to: number;
  fromDateISO: string;
  toDateISO: string;
  movedIntoRange: boolean;
}

/**
 * Detect a genuine improvement across a parameter's readings: the earliest
 * reading was out of range, and the latest reading is strictly closer to (or
 * inside) the range. Returns null when there is no real improvement to show.
 */
export function detectImprovement(readings: Reading[]): Improvement | null {
  if (readings.length < 2) return null;
  const sorted = [...readings].sort(
    (a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime(),
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  const firstOut = distanceOutside(first.value, first.refLow, first.refHigh);
  if (firstOut <= 0) return null; // must have started out of range

  const lastOut = distanceOutside(last.value, last.refLow, last.refHigh);
  if (lastOut >= firstOut) return null; // must be strictly closer to range

  return {
    from: first.value,
    to: last.value,
    fromDateISO: first.dateISO,
    toDateISO: last.dateISO,
    movedIntoRange: inRange(last.value, last.refLow, last.refHigh),
  };
}

/** Calm, factual phrasing, e.g. "Your Vitamin D has moved from 18 to 31 ng/mL". */
export function buildImprovementCopy(
  canonical: string,
  imp: Improvement,
  unit: string,
): string {
  const unitPart = unit ? ` ${unit}` : "";
  return `Your ${canonical} has moved from ${imp.from} to ${imp.to}${unitPart}.`;
}
