/**
 * lib/compare/summary.ts — the "what changed" reading for the comparison page
 * (Redesign Phase 7). The founder's point: "compare your last 3 reports — still no
 * summary, no comparison except just values." This closes that gap at the
 * comparison layer, the same way Phase 2 did for a single report.
 *
 * DETERMINISTIC, like the report summary: CODE decides which values are named (the
 * ones that actually moved between the two most recent reports) and the order;
 * only the phrasing assembles EXISTING cited content (each parameter's one-liner).
 * No model, no invented significance — it states WHAT moved and WHAT the parameter
 * does, never what the movement MEANS clinically (T2). Trend direction is factual
 * ("rose"/"fell"), never good/bad, never coloured.
 */
import type { Comparison } from "@/lib/compare/build";
import {
  buildSynthesisPartB,
  buildSynthesisPartC,
  type SynthParam,
  type PartBStatement,
} from "@/lib/results/synthesis";

const FLAGGED: ReadonlySet<string> = new Set([
  "low",
  "high",
  "borderline_low",
  "borderline_high",
  "critical_low",
  "critical_high",
]);

/**
 * Session 1 Task 4 — how a changed parameter relates to the previous report:
 * - new: flagged now, was within range before (or no previous value)
 * - persistent: flagged both now and before, with no movement
 * - resolved: within range now, was flagged before
 * - improved: flagged both reports, but moved toward range
 * - worsened: flagged both reports, moved away from range
 * - stable: within range in both reports (a moved-but-normal value; not tagged)
 */
export type ChangeClass =
  | "new"
  | "persistent"
  | "resolved"
  | "improved"
  | "worsened"
  | "stable";

export interface CompareChange {
  canonical: string;
  from: number;
  to: number;
  unit: string;
  direction: "up" | "down";
  /** Is the CURRENT (newest) value out of range? Used to order the reading. */
  currentFlagged: boolean;
  /** Session 1 Task 4 — classification relative to the previous report. */
  changeClass: ChangeClass;
  /** The factual movement sentence, followed (when classified) by the plain
   * new/persistent/resolved/improved/worsened sentence. FIXES3 finding 14: NO
   * body-role one-liner appended — the compare table already shows that. */
  text: string;
}

export interface CompareChangeSummary {
  changes: CompareChange[];
  /** Total number of parameters that changed (may exceed the capped list). */
  changedCount: number;
  /**
   * FIXES3 Phase 11 — the pattern layer across reports. Reuses the SAME
   * deterministic, cited pattern rules (buildSynthesisPartB) on the CURRENT
   * (newest) values: what a doctor would look at given where the values now sit.
   * Never invented; never says the reader HAS a condition (T2).
   */
  patterns: PartBStatement[];
  /** What has stayed within range in the current report (finding 14). */
  steady: string;
  hasContent: boolean;
}

export const MAX_COMPARE_CHANGES = 6;

const HIGH_SIDE: ReadonlySet<string> = new Set(["high", "borderline_high", "critical_high"]);
const LOW_SIDE: ReadonlySet<string> = new Set(["low", "borderline_low", "critical_low"]);

/**
 * Session 1 Task 4 — classify a changed parameter from the current vs previous
 * flag and the movement direction (arrow, relative to the previous value). Pure;
 * no diagnosis, purely the relationship of the two readings to the lab's range.
 */
export function classifyChange(
  currentFlag: string,
  previousFlag: string | null,
  arrow: "up" | "down" | null,
): ChangeClass {
  const currentFlagged = FLAGGED.has(currentFlag);
  const previousFlagged = previousFlag !== null && FLAGGED.has(previousFlag);
  if (!currentFlagged) return previousFlagged ? "resolved" : "stable";
  // Flagged now.
  if (!previousFlagged) return "new"; // was within range, or no previous value
  // Flagged in both reports.
  if (arrow === null) return "persistent";
  const towardRange =
    (HIGH_SIDE.has(currentFlag) && arrow === "down") ||
    (LOW_SIDE.has(currentFlag) && arrow === "up");
  return towardRange ? "improved" : "worsened";
}

/** Session 1 Task 4 — the plain classification sentence (never a diagnosis). */
export function changeClassSentence(changeClass: ChangeClass, canonical: string): string {
  switch (changeClass) {
    case "new":
      return `Your ${canonical} is outside your lab's range for the first time in this comparison.`;
    case "persistent":
      return `Your ${canonical} has been outside your lab's range in both reports.`;
    case "resolved":
      return `Your ${canonical} has returned to your lab's reference range.`;
    case "improved":
      return `Your ${canonical} is still outside your lab's range but has moved toward it.`;
    case "worsened":
      return `Your ${canonical} has moved further from your lab's range.`;
    case "stable":
      return "";
  }
}

/**
 * Build the change summary from a comparison. A value is "changed" when the
 * newest column carries a trend arrow (it differs from the next older report
 * that has a value). Deterministic: CODE decides which values are named and the
 * pattern; nothing is invented. FIXES3 finding 14: the change list no longer
 * restates each parameter's one-liner (the table shows it); the "so what" comes
 * from the pattern the current values form.
 */
export function buildCompareChangeSummary(
  comparison: Comparison,
): CompareChangeSummary {
  const rows = comparison.groups.flatMap((g) => g.rows);
  const raw: CompareChange[] = [];
  const current: SynthParam[] = [];

  for (const row of rows) {
    const newest = row.cells[0];
    if (!newest || newest.value === null) continue;
    // The newest value feeds the pattern layer (current state of the report).
    current.push({
      canonical: row.canonical,
      value: newest.value,
      unit: row.unit,
      flag: newest.flag,
      refLow: newest.refLow ?? null,
      refHigh: newest.refHigh ?? null,
    });

    // The value it is being compared against: the next older column with a value.
    let prevValue: number | null = null;
    let prevFlag: string | null = null;
    for (let j = 1; j < row.cells.length; j += 1) {
      if (row.cells[j].value !== null) {
        prevValue = row.cells[j].value;
        prevFlag = row.cells[j].flag;
        break;
      }
    }

    const moved = newest.arrow !== null && prevValue !== null;
    const changeClass = classifyChange(newest.flag, prevFlag, newest.arrow);

    // What enters the change list: anything that MOVED (preserves the existing
    // movement reading), plus flagged states worth surfacing on their own — a
    // value that is newly or persistently out of range even if it didn't move.
    // A "stable" value that merely moved within range is still shown (movement
    // only); a steady-and-within-range value is not a change.
    if (!moved && changeClass !== "persistent" && changeClass !== "new") continue;

    const verb = newest.arrow === "up" ? "rose" : "fell";
    const movementSentence = moved
      ? `Your ${row.canonical} ${verb} from ${prevValue} to ${newest.value} ${row.unit}`.trim() + "."
      : "";
    const classSentence = changeClassSentence(changeClass, row.canonical);
    const text =
      movementSentence && classSentence
        ? `${movementSentence} ${classSentence}`
        : movementSentence || classSentence;

    raw.push({
      canonical: row.canonical,
      from: prevValue ?? newest.value,
      to: newest.value,
      unit: row.unit,
      direction: newest.arrow === "down" ? "down" : "up",
      currentFlagged: FLAGGED.has(newest.flag),
      changeClass,
      text,
    });
  }

  // A value that is STILL out of range leads; then first-appearance order (stable).
  const ordered = raw
    .map((c, i) => ({ c, i }))
    .sort((a, b) => Number(b.c.currentFlagged) - Number(a.c.currentFlagged) || a.i - b.i)
    .map((x) => x.c);

  const capped = ordered.slice(0, MAX_COMPARE_CHANGES);
  const patterns = buildSynthesisPartB(current);
  const steady = buildSynthesisPartC(current);
  return {
    changes: capped,
    changedCount: ordered.length,
    patterns,
    steady,
    hasContent: capped.length > 0 || patterns.length > 0,
  };
}
