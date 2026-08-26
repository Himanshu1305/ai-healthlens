/**
 * lib/pipeline/backfill.ts — pure planner for repairing report_parameters rows
 * that were stored with the buggy flag='unparsed' despite a usable printed range.
 *
 * The plan recomputes the flag with the SAME frozen flagging path the pipeline
 * now uses (flagFromBounds → computeFlag). It never reimplements the thresholds
 * and never proposes touching any column other than `flag`. Deterministic and
 * idempotent: re-planning its own applied output yields zero changes.
 */
import { flagFromBounds } from "@/lib/pipeline/canonicalize";

export interface BackfillRow {
  id: string;
  canonical_value: number | null;
  ref_low: number | null;
  ref_high: number | null;
  flag: string;
}

export interface BackfillPlan {
  scanned: number;
  /** Rows whose flag should change (only wrongly-unparsed rows appear here). */
  changes: Array<{ id: string; from: string; to: string }>;
  /** Wrongly-unparsed rows left as-is (no usable range / 0-0 / non-numeric). */
  skipped: number;
  byFlag: Record<string, number>;
}

export function planBackfill(rows: readonly BackfillRow[]): BackfillPlan {
  const changes: BackfillPlan["changes"] = [];
  const byFlag: Record<string, number> = {};
  let skipped = 0;

  for (const r of rows) {
    // Only ever touch rows currently marked unparsed — a correct flag is left
    // exactly as it is.
    if (r.flag !== "unparsed") continue;
    // No critical bounds are stored on report_parameters; the unparsed set never
    // had them applied, so null criticals reproduce the correct non-critical flag.
    const to = flagFromBounds(r.canonical_value, r.ref_low, r.ref_high, null, null);
    // Still unparsed (no usable range, 0/0 artefact, or non-numeric) → legitimate,
    // leave it alone.
    if (to === "unparsed") {
      skipped++;
      continue;
    }
    changes.push({ id: r.id, from: r.flag, to });
    byFlag[to] = (byFlag[to] ?? 0) + 1;
  }

  return { scanned: rows.length, changes, skipped, byFlag };
}
