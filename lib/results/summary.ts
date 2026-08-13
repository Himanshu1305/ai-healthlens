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
  refLow: number;
  refHigh: number;
  flag: string;
}

export interface Summary {
  total: number;
  normal: number;
  slightlyOutside: number;
  low: number;
  high: number;
  critical: number;
}

export type Tone = "good" | "warn" | "critical" | "muted";

export function computeSummary(params: readonly ParamLike[]): Summary {
  const s: Summary = { total: params.length, normal: 0, slightlyOutside: 0, low: 0, high: 0, critical: 0 };
  for (const p of params) {
    switch (p.flag) {
      case "normal":
        s.normal++;
        break;
      case "borderline_low":
      case "borderline_high":
        s.slightlyOutside++;
        break;
      case "low":
        s.low++;
        break;
      case "high":
        s.high++;
        break;
      case "critical_low":
      case "critical_high":
        s.critical++;
        break;
      default:
        break; // unparsed — not counted in the headline buckets
    }
  }
  return s;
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
