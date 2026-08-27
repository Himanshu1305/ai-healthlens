/**
 * lib/plans/downgrade.ts — the subscription downgrade sweep (pure decision).
 *
 * When a subscription is cancelled the user keeps access until the period they
 * PAID for ends; only after that does their plan return to `free`. A scheduled
 * job reads profiles and calls this planner; the planner never touches the DB.
 *
 * THREE PROTECTIONS (BornClock lessons + 2B rules — the easiest way to lock
 * yourself out is to get these wrong):
 *   1. A plan with NO subscription_id is a MANUAL grant, never a lapsed payment.
 *      The founder's `unlimited` (and any `admin`) is set by hand, not through
 *      Razorpay — the sweep must skip it. Never downgrade unlimited/admin.
 *   2. A NULL plan is `free`, never `pro`. The sweep never upgrades anything.
 *   3. A `pro` plan with a NULL subscription_id is a manual grant too — leave it
 *      alone and surface it for human review rather than silently downgrading.
 */

export type SweepAction =
  | "downgrade" // cancelled + paid period ended → set plan to free
  | "skip_free" // already free / null / unknown — nothing to do
  | "skip_manual_grant" // unlimited/admin — protected internal grant
  | "review_manual_pro" // pro with no subscription_id — leave alone, flag
  | "skip_active" // paid, subscription still active
  | "skip_not_due"; // cancelled but the paid period has not ended yet

export interface SweepRow {
  id: string;
  plan: string | null | undefined;
  subscriptionId: string | null | undefined;
  subscriptionStatus: string | null | undefined;
  /** ISO instant the paid period ends. */
  currentPeriodEnd: string | null | undefined;
}

export interface SweepDecision {
  id: string;
  action: SweepAction;
}

export interface SweepResult {
  /** Ids to set to `free`. */
  downgrade: string[];
  /** Ids needing human review (manual `pro` with no subscription). */
  review: string[];
  decisions: SweepDecision[];
}

/** A subscription status that means the subscription is no longer renewing. */
const ENDED_STATUSES = new Set(["cancelled", "canceled", "completed", "expired"]);

function decide(row: SweepRow, now: Date): SweepAction {
  const plan = (row.plan ?? "free").trim() || "free";

  // Protection 1 + 2: internal/manual grants and free are never downgraded.
  if (plan === "unlimited" || plan === "admin") return "skip_manual_grant";
  if (plan !== "pro") return "skip_free"; // free / null / unknown → nothing to do

  // plan === 'pro'
  // Protection 3: pro with no subscription is a manual grant — flag, don't touch.
  if (!row.subscriptionId) return "review_manual_pro";

  const status = (row.subscriptionStatus ?? "").toLowerCase();
  if (!ENDED_STATUSES.has(status)) return "skip_active";

  // Cancelled/ended: only downgrade once the paid period has actually elapsed.
  if (!row.currentPeriodEnd) return "skip_not_due";
  const ended = Date.parse(row.currentPeriodEnd);
  if (Number.isNaN(ended) || now.getTime() < ended) return "skip_not_due";

  return "downgrade";
}

/** Plan the downgrade sweep over profile rows. Pure and idempotent. */
export function planDowngradeSweep(rows: SweepRow[], now: Date = new Date()): SweepResult {
  const decisions = rows.map((r) => ({ id: r.id, action: decide(r, now) }));
  return {
    downgrade: decisions.filter((d) => d.action === "downgrade").map((d) => d.id),
    review: decisions.filter((d) => d.action === "review_manual_pro").map((d) => d.id),
    decisions,
  };
}
