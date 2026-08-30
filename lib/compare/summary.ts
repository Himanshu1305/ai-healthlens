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

export interface CompareChange {
  canonical: string;
  from: number;
  to: number;
  unit: string;
  direction: "up" | "down";
  /** Is the CURRENT (newest) value out of range? Used to order the reading. */
  currentFlagged: boolean;
  /** The factual movement sentence. FIXES3 finding 14: NO body-role one-liner
   * appended — that duplicates the one-liner the compare table already shows. */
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

    if (newest.arrow === null) continue;
    // The value it is being compared against: the next older column with a value.
    let from: number | null = null;
    for (let j = 1; j < row.cells.length; j += 1) {
      if (row.cells[j].value !== null) {
        from = row.cells[j].value;
        break;
      }
    }
    if (from === null) continue;

    const verb = newest.arrow === "up" ? "rose" : "fell";
    raw.push({
      canonical: row.canonical,
      from,
      to: newest.value,
      unit: row.unit,
      direction: newest.arrow,
      currentFlagged: FLAGGED.has(newest.flag),
      text: `Your ${row.canonical} ${verb} from ${from} to ${newest.value} ${row.unit}`.trim() + ".",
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
