/**
 * lib/results/value-line.ts — the PURE geometry + display model for the number
 * line (Phase 1). Kept in a `.ts` module (not the `.tsx` component) so vitest can
 * import and test it directly (lesson #10/#41): the component renders what this
 * returns, and Playwright asserts the rendered pixels are visible.
 *
 * S2 (safety): this NEVER computes or overrides a flag. It receives the
 * code-computed flag from the frozen flagging path and DISPLAYS it. The only
 * thing it computes is the marker's PIXEL POSITION — a visual, not a verdict.
 *
 * S5 (safety): red is reserved for a critical value. Tone comes from `statusTone`
 * (normal→good, borderline/low/high→warn, critical→critical, else muted), so a
 * borderline or out-of-range value is amber, never red.
 */
import { statusTone, type Tone } from "@/lib/results/summary";

/** The band (acceptable range) occupies this central slice of the track. */
export const BAND_START_PCT = 28;
export const BAND_END_PCT = 72;
/** A marker never sits flush to the edge — extreme values clamp here, still visible. */
export const MARKER_MIN_PCT = 3;
export const MARKER_MAX_PCT = 97;

export type RangeShape = "full" | "one_sided_low" | "one_sided_high" | "none";

function finite(n: number | null): n is number {
  return n !== null && Number.isFinite(n);
}

/**
 * What kind of range did the lab print? Mirrors build.ts `hasUsableRange` so the
 * line and the card agree: both-null (or the 0/0 parsing artefact) → no range.
 */
export function rangeShape(refLow: number | null, refHigh: number | null): RangeShape {
  const lo = finite(refLow);
  const hi = finite(refHigh);
  if (lo && hi) {
    if ((refLow as number) === 0 && (refHigh as number) === 0) return "none"; // 0/0 artefact
    return "full";
  }
  if (hi) return "one_sided_high";
  if (lo) return "one_sided_low";
  return "none";
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** The visual band geometry (which slice of the track is shaded as "acceptable"). */
export function bandGeometry(shape: RangeShape): { startPct: number; endPct: number } {
  switch (shape) {
    case "full":
      return { startPct: BAND_START_PCT, endPct: BAND_END_PCT };
    case "one_sided_high":
      // Acceptable is "up to the printed high" — shade from the left edge to it.
      return { startPct: MARKER_MIN_PCT, endPct: BAND_END_PCT };
    case "one_sided_low":
      // Acceptable is "at least the printed low" — shade from it to the right edge.
      return { startPct: BAND_START_PCT, endPct: MARKER_MAX_PCT };
    default:
      return { startPct: 0, endPct: 0 };
  }
}

/**
 * The marker's position as a percentage across the track. A value inside the
 * range lands inside the band; below lands left of it; above lands right of it.
 * Extreme values clamp to the visible edge (so 10× the upper bound never breaks
 * the layout). NEVER a verdict — purely where to draw the dot.
 */
export function computeMarkerPercent(
  value: number,
  refLow: number | null,
  refHigh: number | null,
): number {
  if (!Number.isFinite(value)) return 50;
  const shape = rangeShape(refLow, refHigh);
  if (shape === "full") {
    const lo = refLow as number;
    const hi = refHigh as number;
    const span = hi - lo;
    if (span <= 0) return (BAND_START_PCT + BAND_END_PCT) / 2;
    const raw = BAND_START_PCT + ((value - lo) / span) * (BAND_END_PCT - BAND_START_PCT);
    return clamp(raw, MARKER_MIN_PCT, MARKER_MAX_PCT);
  }
  if (shape === "one_sided_high") {
    const hi = refHigh as number;
    if (hi <= 0) return (BAND_START_PCT + BAND_END_PCT) / 2;
    const raw = (value / hi) * BAND_END_PCT;
    return clamp(raw, MARKER_MIN_PCT, MARKER_MAX_PCT);
  }
  if (shape === "one_sided_low") {
    const lo = refLow as number;
    const denom = lo === 0 ? 1 : Math.abs(lo);
    const raw = BAND_START_PCT + ((value - lo) / denom) * (BAND_END_PCT - BAND_START_PCT);
    return clamp(raw, MARKER_MIN_PCT, MARKER_MAX_PCT);
  }
  return 50;
}

/** Is the true value off the visible track (below the low edge / above the high edge)? */
export function markerBeyond(
  value: number,
  refLow: number | null,
  refHigh: number | null,
): "left" | "right" | null {
  const shape = rangeShape(refLow, refHigh);
  if (shape === "full") {
    if (value < (refLow as number)) return "left";
    if (value > (refHigh as number)) return "right";
    return null;
  }
  if (shape === "one_sided_high") {
    if (value > (refHigh as number)) return "right";
    return null;
  }
  if (shape === "one_sided_low") {
    if (value < (refLow as number)) return "left";
    return null;
  }
  return null;
}

/** A plain-English status label used by the harness + as a fallback (the card
 * passes the localised label from `results.status_*`). */
export function defaultStatusLabel(flag: string): string {
  switch (flag) {
    case "critical_high":
      return "Critically high — seek urgent medical attention";
    case "critical_low":
      return "Critically low — seek urgent medical attention";
    case "high":
      return "Above your lab's range";
    case "low":
      return "Below your lab's range";
    case "borderline_high":
    case "borderline_low":
      return "Slightly outside typical range";
    case "normal":
      return "Within range";
    default:
      return "Couldn't compare this value";
  }
}

export interface ValueLineModel {
  /** The flag exactly as passed in — displayed, never recomputed (S2). */
  flag: string;
  /** Tone derived from the flag ALONE via statusTone. */
  tone: Tone;
  /** True only for a critical flag — the ONLY case allowed the red token (S5). */
  isCritical: boolean;
  shape: RangeShape;
  hasRange: boolean;
  markerPercent: number;
  band: { startPct: number; endPct: number };
  beyond: "left" | "right" | null;
  /** `${value} ${unit}` exactly — the value is never rounded or reformatted. */
  valueDisplay: string;
}

export interface ValueLineInput {
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: string;
}

/** Build the full display model. Pure — the component renders exactly this. */
export function valueLineModel(input: ValueLineInput): ValueLineModel {
  const shape = rangeShape(input.refLow, input.refHigh);
  const tone = statusTone(input.flag);
  return {
    flag: input.flag,
    tone,
    isCritical: tone === "critical",
    shape,
    hasRange: shape !== "none",
    markerPercent: computeMarkerPercent(input.value, input.refLow, input.refHigh),
    band: bandGeometry(shape),
    beyond: markerBeyond(input.value, input.refLow, input.refHigh),
    valueDisplay: `${input.value} ${input.unit}`.trim(),
  };
}
