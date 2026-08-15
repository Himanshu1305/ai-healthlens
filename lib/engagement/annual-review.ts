/**
 * lib/engagement/annual-review.ts — a truthful year-in-review summary.
 *
 * Summarises reports uploaded, parameters tracked, values that changed, values
 * that stayed stable, and questions raised. It deliberately produces NO
 * synthetic health score of any kind — a single "health number" would be both
 * misleading and outside our informational scope.
 *
 * Pure: `now` is injected.
 */
import { monthsBetween } from "@/lib/engagement/retest";

export interface AnnualReport {
  dateISO: string;
}

export interface AnnualParameterReading {
  canonical: string;
  value: number;
  dateISO: string;
  /** true when this reading was outside its reference range. */
  outOfRange: boolean;
}

export interface ValueChange {
  canonical: string;
  from: number;
  to: number;
}

export interface AnnualReview {
  hasData: boolean;
  reportsUploaded: number;
  parametersTracked: number;
  valuesChanged: ValueChange[];
  valuesStable: string[];
  questionsRaised: number;
}

/** Relative change treated as "stable" if within this fraction. */
const STABLE_FRACTION = 0.05;

export function buildAnnualReview(
  reports: AnnualReport[],
  parameters: AnnualParameterReading[],
  nowISO: string,
  windowMonths = 12,
): AnnualReview {
  const recentReports = reports.filter(
    (r) => monthsBetween(r.dateISO, nowISO) < windowMonths,
  );
  const recentParams = parameters.filter(
    (p) => monthsBetween(p.dateISO, nowISO) < windowMonths,
  );

  const byCanonical = new Map<string, AnnualParameterReading[]>();
  for (const p of recentParams) {
    const arr = byCanonical.get(p.canonical) ?? [];
    arr.push(p);
    byCanonical.set(p.canonical, arr);
  }

  const valuesChanged: ValueChange[] = [];
  const valuesStable: string[] = [];

  for (const [canonical, readings] of byCanonical) {
    if (readings.length < 2) continue;
    const sorted = [...readings].sort(
      (a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime(),
    );
    const from = sorted[0].value;
    const to = sorted[sorted.length - 1].value;
    const denom = Math.abs(from) || 1;
    const rel = Math.abs(to - from) / denom;
    if (rel <= STABLE_FRACTION) valuesStable.push(canonical);
    else valuesChanged.push({ canonical, from, to });
  }

  const questionsRaised = recentParams.filter((p) => p.outOfRange).length;

  return {
    hasData: recentReports.length > 0,
    reportsUploaded: recentReports.length,
    parametersTracked: byCanonical.size,
    valuesChanged,
    valuesStable,
    questionsRaised,
  };
}
