/**
 * lib/results/summary.ts — results summary + ordering (pure, testable).
 *
 * Behavioral design: lead with the overall picture; order cards so the ones that
 * warrant attention come first (critical → slightly-outside → low/high → normal),
 * never opening on the scariest number by accident.
 */
export interface ParamLike {
  canonical: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: string;
}

export interface Summary {
  total: number;
  normal: number;
  slightlyOutside: number;
  low: number;
  high: number;
  critical: number;
  /** Values with no usable range or that couldn't be read — not comparable. */
  uncomparable: number;
  /**
   * Directional roll-ups for the headline (BUG 7). "Outside the range" is what a
   * worried reader needs first, so borderline AND critical fold into the
   * above/below counts rather than being split into separate lines:
   *   above = borderline_high + high + critical_high
   *   below = borderline_low  + low  + critical_low
   *   outside = above + below  (every flagged value)
   * The borderline/critical DISTINCTION still shows on the individual cards.
   */
  above: number;
  below: number;
  outside: number;
}

export type Tone = "good" | "warn" | "critical" | "muted";

export function computeSummary(params: readonly ParamLike[]): Summary {
  const s: Summary = {
    total: params.length,
    normal: 0,
    slightlyOutside: 0,
    low: 0,
    high: 0,
    critical: 0,
    uncomparable: 0,
    above: 0,
    below: 0,
    outside: 0,
  };
  for (const p of params) {
    switch (p.flag) {
      case "normal":
        s.normal++;
        break;
      case "borderline_low":
        s.slightlyOutside++;
        s.below++;
        break;
      case "borderline_high":
        s.slightlyOutside++;
        s.above++;
        break;
      case "low":
        s.low++;
        s.below++;
        break;
      case "high":
        s.high++;
        s.above++;
        break;
      case "critical_low":
        s.critical++;
        s.below++;
        break;
      case "critical_high":
        s.critical++;
        s.above++;
        break;
      default:
        // "unparsed" and any unknown flag — the value could not be compared to a
        // range. Counted so EVERY parameter is accounted for in the summary.
        s.uncomparable++;
        break;
    }
  }
  s.outside = s.above + s.below;
  return s;
}

/**
 * The accounting invariant: every parameter lands in exactly one bucket, so the
 * buckets sum to the total. Used by the results page and asserted in tests.
 */
export function summaryAccountsForAll(s: Summary): boolean {
  const bucketsSum =
    s.normal + s.slightlyOutside + s.low + s.high + s.critical + s.uncomparable ===
    s.total;
  // The headline arithmetic (BUG 7): outside + within + uncomparable == total,
  // and outside splits exactly into above + below (no value double-counted).
  const headlineSum =
    s.outside + s.normal + s.uncomparable === s.total &&
    s.above + s.below === s.outside;
  return bucketsSum && headlineSum;
}

export function flagPriority(flag: string): number {
  switch (flag) {
    case "critical_low":
    case "critical_high":
      return 0;
    case "borderline_low":
    case "borderline_high":
      return 1;
    case "low":
    case "high":
      return 2;
    case "normal":
      return 3;
    default:
      return 4; // unparsed
  }
}

/** Stable ordering: attention-worthy first, normal last. */
export function orderParameters<T extends { flag: string }>(params: readonly T[]): T[] {
  return [...params].sort((a, b) => flagPriority(a.flag) - flagPriority(b.flag));
}

/** The tone drives the color; color is NEVER the only signal (icon+label too). */
export function statusTone(flag: string): Tone {
  switch (flag) {
    case "normal":
      return "good";
    case "borderline_low":
    case "borderline_high":
    case "low":
    case "high":
      return "warn";
    case "critical_low":
    case "critical_high":
      return "critical";
    default:
      return "muted";
  }
}

export function allWithinRange(s: Summary): boolean {
  return s.total > 0 && s.normal === s.total;
}

/** Critical values (or an explicit urgent flag) must lead the entire page. */
export function shouldLeadWithUrgent(s: Summary, urgentCare = false): boolean {
  return s.critical > 0 || urgentCare;
}
