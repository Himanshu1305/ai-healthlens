/**
 * lib/plans/backfill-null.ts — pure planner for the NULL-plan backfill.
 *
 * A profile with a NULL `plan` must be treated as `free`, never crash. At the DB
 * level `profiles.plan` is already `not null default 'free'`, so NULLs should not
 * exist — but if any legacy row does, this backfill sets it to 'free'. Pure and
 * idempotent: a second run finds nothing to do.
 */
export interface ProfilePlanRow {
  id: string;
  plan: string | null | undefined;
}

export interface NullPlanBackfillPlan {
  /** Ids whose plan is NULL/undefined and should be set to 'free'. */
  toUpdate: string[];
  /** Count of rows left untouched (non-NULL plans). */
  unchanged: number;
}

export function planNullPlanBackfill(
  rows: ProfilePlanRow[],
): NullPlanBackfillPlan {
  const toUpdate = rows
    .filter((r) => r.plan === null || r.plan === undefined)
    .map((r) => r.id);
  return { toUpdate, unchanged: rows.length - toUpdate.length };
}
