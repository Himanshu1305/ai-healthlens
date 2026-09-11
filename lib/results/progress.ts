/**
 * lib/results/progress.ts — Session 4 Task 6. A plain-language progress narrative
 * for a reader with 3+ reports. DETERMINISTIC and PURE. Every trendSentence holds
 * the T2 line: it describes movement RELATIVE TO THE LAB'S RANGE only —
 *   ✓ "Your ferritin has returned to your lab's reference range"
 *   ✓ "Your HbA1c has moved toward your lab's reference range"
 *   ✓ "Your LDL has moved further from your lab's reference range"
 *   ✗ "Your condition is improving" / "You are getting better/worse" — NEVER.
 * It never predicts a future trajectory, never uses alarming words, and the UI
 * never renders "worsening" in red (a hard rule — see the annual-review styling).
 */

export type ProgressTrend =
  | "improved"
  | "improving"
  | "worsened"
  | "worsening"
  | "stable-good"
  | "stable-flagged"
  | "variable";

export interface ProgressReading {
  value: number;
  refLow: number;
  refHigh: number;
  dateISO: string;
}

export interface ParameterProgress {
  canonical: string;
  trend: ProgressTrend;
  trendSentence: string;
  oldestDate: string;
  newestDate: string;
  currentlyNormal: boolean;
}

export interface ProgressSummary {
  improved: ParameterProgress[];
  improving: ParameterProgress[];
  needsAttention: ParameterProgress[]; // worsened or worsening
  stable: ParameterProgress[]; // stable-good only
  hasContent: boolean;
}

function inRange(r: ProgressReading): boolean {
  return r.value >= r.refLow && r.value <= r.refHigh;
}
function distanceOutside(r: ProgressReading): number {
  if (r.value < r.refLow) return r.refLow - r.value;
  if (r.value > r.refHigh) return r.value - r.refHigh;
  return 0;
}

function sentence(canonical: string, trend: ProgressTrend): string {
  switch (trend) {
    case "improved":
      return `Your ${canonical} has returned to your lab's reference range.`;
    case "improving":
      return `Your ${canonical} has moved toward your lab's reference range.`;
    case "worsened":
      return `Your ${canonical} has moved outside your lab's reference range.`;
    case "worsening":
      return `Your ${canonical} has moved further from your lab's reference range.`;
    case "stable-good":
      return `Your ${canonical} has remained within your lab's reference range.`;
    case "stable-flagged":
      return `Your ${canonical} has stayed outside your lab's reference range.`;
    case "variable":
      return `Your ${canonical} has varied across your reports.`;
  }
}

/** The progress of ONE parameter, or null when there are fewer than 2 comparable
 *  readings. Readings are sorted oldest → newest by date here. */
export function buildParameterProgress(
  canonical: string,
  readingsIn: ProgressReading[],
): ParameterProgress | null {
  const readings = [...readingsIn].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  if (readings.length < 2) return null;
  const oldest = readings[0];
  const newest = readings[readings.length - 1];
  const oldestIn = inRange(oldest);
  const newestIn = inRange(newest);
  const allIn = readings.every(inRange);
  const noneIn = readings.every((r) => !inRange(r));

  let trend: ProgressTrend;
  if (allIn) trend = "stable-good";
  else if (!oldestIn && newestIn) trend = "improved";
  else if (oldestIn && !newestIn) trend = "worsened";
  else if (!newestIn) {
    // Still flagged now: compare the newest distance to the oldest.
    const dNew = distanceOutside(newest);
    const dOld = distanceOutside(oldest);
    if (dNew < dOld) trend = "improving";
    else if (dNew > dOld) trend = "worsening";
    else trend = noneIn ? "stable-flagged" : "variable";
  } else {
    trend = "variable";
  }

  return {
    canonical,
    trend,
    trendSentence: sentence(canonical, trend),
    oldestDate: oldest.dateISO,
    newestDate: newest.dateISO,
    currentlyNormal: newestIn,
  };
}

/**
 * The whole progress summary. `reportCount` gates content: the narrative is only
 * meaningful with 3+ reports, so hasContent is false below that (the caller then
 * shows no progress section).
 */
export function buildProgress(
  seriesByCanonical: Map<string, ProgressReading[]>,
  reportCount: number,
): ProgressSummary {
  const improved: ParameterProgress[] = [];
  const improving: ParameterProgress[] = [];
  const needsAttention: ParameterProgress[] = [];
  const stable: ParameterProgress[] = [];

  if (reportCount >= 3) {
    for (const [canonical, readings] of seriesByCanonical) {
      const p = buildParameterProgress(canonical, readings);
      if (!p) continue;
      if (p.trend === "improved") improved.push(p);
      else if (p.trend === "improving") improving.push(p);
      else if (p.trend === "worsened" || p.trend === "worsening") needsAttention.push(p);
      else if (p.trend === "stable-good") stable.push(p);
    }
  }

  return {
    improved,
    improving,
    needsAttention,
    stable,
    hasContent:
      reportCount >= 3 &&
      improved.length + improving.length + needsAttention.length + stable.length > 0,
  };
}
