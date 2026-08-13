/**
 * lib/pipeline/flagging.ts — deterministic reference-range flagging.
 *
 * Pure. No I/O, no clock, no randomness. Given a value and its reference bounds
 * (and optional critical bounds), returns exactly one Flag.
 *
 * Rules:
 *  - Anything non-finite, or a malformed range (refLow > refHigh), is "unparsed"
 *    — NEVER a false "normal".
 *  - Critical bounds win over everything else.
 *  - Only values OUTSIDE the reference range are ever flagged. A value within
 *    [refLow, refHigh] (inclusive) is always "normal" — proximity to a bound does
 *    not flag an in-range value.
 *  - "borderline" = just outside a bound, within 5% of that bound's magnitude
 *    (inclusive at exactly 5%); further out is "low"/"high".
 */
import type { Flag } from "@/lib/types";

const BORDERLINE_FRACTION = 0.05;

function isFiniteNumber(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

export function computeFlag(
  value: number,
  refLow: number,
  refHigh: number,
  criticalLow?: number,
  criticalHigh?: number,
): Flag {
  // Unparseable inputs or a malformed range never masquerade as "normal".
  if (!isFiniteNumber(value) || !isFiniteNumber(refLow) || !isFiniteNumber(refHigh)) {
    return "unparsed";
  }
  if (refLow > refHigh) {
    return "unparsed";
  }

  // Critical bounds win over everything.
  if (isFiniteNumber(criticalLow) && value <= criticalLow) return "critical_low";
  if (isFiniteNumber(criticalHigh) && value >= criticalHigh) return "critical_high";

  const lowMargin = Math.abs(refLow) * BORDERLINE_FRACTION;
  const highMargin = Math.abs(refHigh) * BORDERLINE_FRACTION;

  if (value < refLow) {
    return refLow - value <= lowMargin ? "borderline_low" : "low";
  }
  if (value > refHigh) {
    return value - refHigh <= highMargin ? "borderline_high" : "high";
  }

  // Within the reference range (inclusive) → normal. In-range values are never
  // flagged, even when close to a bound.
  return "normal";
}
