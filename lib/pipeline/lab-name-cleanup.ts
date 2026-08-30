/**
 * lib/pipeline/lab-name-cleanup.ts — the pure planner for nulling stale
 * package-name lab values (finding 3).
 *
 * The FIXES2 extractor fix is correct (verified live: the vision path now
 * rejects "MDx Joints & Bones Wellness"; a fresh MedPlus report returns
 * "MedPlus"). But reports processed BEFORE that deploy still carry the wrong
 * stored `lab_name`. FIXES2 deliberately did not backfill. This planner decides
 * which stored values are package/panel names and must be nulled to
 * "Lab not identified" — honest, and it protects the comparison's shared-range
 * decision (a wrong lab identity would let two reports claim a shared range).
 *
 * Uses the SAME `looksLikePackageName` rule the live extractor uses — a single
 * source of truth. A legitimate lab name (MedPlus, "X Diagnostics", "Y
 * Pathology") is never touched. Idempotent: once nulled, a package row no longer
 * matches, so a second run changes nothing.
 */
import { looksLikePackageName } from "@/supabase/functions/_shared/report-meta";

export interface LabNameRow {
  id: string;
  lab_name: string | null;
}

export interface LabNameChange {
  id: string;
  from: string;
  to: null;
}

export interface LabNameCleanupPlan {
  scanned: number;
  changes: LabNameChange[];
  /** Rows with a lab name that is a legitimate lab and is kept. */
  kept: number;
}

/**
 * Decide which stored lab names are package/panel names and must be nulled.
 * ONLY nulls values that match the package-name pattern — never a plausible lab.
 */
export function planLabNameCleanup(
  rows: readonly LabNameRow[],
): LabNameCleanupPlan {
  const withName = rows.filter((r) => r.lab_name != null && r.lab_name !== "");
  const changes: LabNameChange[] = [];
  for (const r of withName) {
    const name = r.lab_name as string;
    if (looksLikePackageName(name)) {
      changes.push({ id: r.id, from: name, to: null });
    }
  }
  return {
    scanned: withName.length,
    changes,
    kept: withName.length - changes.length,
  };
}
