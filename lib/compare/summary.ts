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
  /** The assembled sentence: body-role one-liner + the factual movement. */
  text: string;
}

export interface CompareChangeSummary {
  changes: CompareChange[];
  /** Total number of parameters that changed (may exceed the capped list). */
  changedCount: number;
  hasContent: boolean;
}

export const MAX_COMPARE_CHANGES = 6;

function asSentence(s: string): string {
  const t = s.trim().replace(/\s+/g, " ").replace(/[.\s]+$/, "");
  return t ? `${t}.` : "";
}

/**
 * Build the change summary from a comparison. `bodyRoleOf` supplies each
 * parameter's cited one-liner (the caller has content access). A value is "changed"
 * when the newest column carries a trend arrow (it differs from the next older
 * report that has a value).
 */
export function buildCompareChangeSummary(
  comparison: Comparison,
  bodyRoleOf: (canonical: string) => string | undefined,
): CompareChangeSummary {
  const rows = comparison.groups.flatMap((g) => g.rows);
  const raw: CompareChange[] = [];

  for (const row of rows) {
    const newest = row.cells[0];
    if (!newest || newest.value === null || newest.arrow === null) continue;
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
    const role = bodyRoleOf(row.canonical);
    const movement = `Your ${row.canonical} ${verb} from ${from} to ${newest.value} ${row.unit}`.trim() + ".";
    raw.push({
      canonical: row.canonical,
      from,
      to: newest.value,
      unit: row.unit,
      direction: newest.arrow,
      currentFlagged: FLAGGED.has(newest.flag),
      // The value CHANGE first (name + numbers), THEN what the parameter does —
      // the reader knows what they are looking at before the elaboration
      // (finding 1). e.g. "Your Hemoglobin fell from 15.1 to 11.4 gm/dL.
      // Haemoglobin is what carries oxygen from your lungs to the rest of your body."
      text: role ? `${movement} ${asSentence(role)}` : movement,
    });
  }

  // A value that is STILL out of range leads; then first-appearance order (stable).
  const ordered = raw
    .map((c, i) => ({ c, i }))
    .sort((a, b) => Number(b.c.currentFlagged) - Number(a.c.currentFlagged) || a.i - b.i)
    .map((x) => x.c);

  const capped = ordered.slice(0, MAX_COMPARE_CHANGES);
  return { changes: capped, changedCount: ordered.length, hasContent: capped.length > 0 };
}
