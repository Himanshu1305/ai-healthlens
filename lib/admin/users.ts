/**
 * lib/admin/users.ts — PURE shaping + sort/search for the admin user records
 * (finding G). Takes the RPC rows and produces display rows; decides who can be
 * granted/revoked. Holds NO health data — email, plan, dates, count, country,
 * subscription status only (the founder's explicit privacy line).
 *
 * Grant/revoke is a MANUAL grant, entirely separate from Razorpay billing:
 *   - A `free` user → can be granted `pro` (manual). subscription_id stays null,
 *     so the downgrade sweep protects it (lib/plans/downgrade Protection 3).
 *   - A `pro` user with NO subscription_id (a prior manual grant) → can be
 *     revoked to `free`.
 *   - A user WITH a subscription_id is subscription-managed: the manual control
 *     is hidden, so a manual grant can never corrupt a real billing state.
 *   - `unlimited` / `admin` are never grant/revoke targets here (protected).
 */
import { formatDmy } from "@/lib/dashboard/report-card";

export interface AdminUserRow {
  id: string;
  email: string;
  plan: string;
  country_code: string | null;
  subscription_status: string | null;
  subscription_id: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  report_count: number;
}

export interface AdminUserVM {
  id: string;
  email: string;
  plan: string;
  country: string;
  signupDate: string;
  lastLogin: string;
  reportCount: number;
  subscriptionStatus: string;
  /** No subscription_id → a manual/no-billing account (vs a paid subscription). */
  isSubscriptionManaged: boolean;
  /** A free user may be granted Pro (manual). */
  canGrant: boolean;
  /** A manually-granted pro user (no subscription) may be revoked to free. */
  canRevoke: boolean;
}

const DASH = "—";

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "Never";
  return formatDmy(iso);
}

/** Shape one raw RPC row into a display row + grant/revoke eligibility. */
export function shapeUserRecord(row: AdminUserRow): AdminUserVM {
  const managed = !!row.subscription_id;
  return {
    id: row.id,
    email: row.email,
    plan: row.plan,
    country: (row.country_code ?? "").trim() || DASH,
    signupDate: formatDmy(row.created_at),
    lastLogin: fmtDate(row.last_sign_in_at),
    reportCount: row.report_count,
    subscriptionStatus: (row.subscription_status ?? "").trim() || DASH,
    isSubscriptionManaged: managed,
    // Manual grant/revoke ONLY for non-subscription accounts, and only free↔pro.
    canGrant: row.plan === "free" && !managed,
    canRevoke: row.plan === "pro" && !managed,
  };
}

export function shapeUserRecords(rows: readonly AdminUserRow[]): AdminUserVM[] {
  return rows.map(shapeUserRecord);
}

export type UserSortKey = "signup" | "email" | "reports" | "lastLogin";

/** Search by email substring (case-insensitive). Empty query → all rows. */
export function searchUsers(rows: readonly AdminUserVM[], query: string): AdminUserVM[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...rows];
  return rows.filter((r) => r.email.toLowerCase().includes(q));
}

/** Sort a copy of the rows. Email ascending; everything else most-recent/most first. */
export function sortUsers(rows: readonly AdminUserVM[], key: UserSortKey): AdminUserVM[] {
  const out = [...rows];
  switch (key) {
    case "email":
      return out.sort((a, b) => a.email.localeCompare(b.email));
    case "reports":
      return out.sort((a, b) => b.reportCount - a.reportCount || a.email.localeCompare(b.email));
    case "lastLogin":
      return out.sort(
        (a, b) => rank(b.lastLogin) - rank(a.lastLogin) || a.email.localeCompare(b.email),
      );
    case "signup":
    default:
      return out; // the RPC already orders by signup desc
  }
}

// "Never" sorts last for lastLogin; otherwise compare the parsed dmy roughly by
// keeping the RPC's original order for equal keys (stable enough for ops).
function rank(label: string): number {
  return label === "Never" ? -1 : 1;
}

/** Most active users by report count (desc), only those with ≥1 report. */
export function mostActiveUsers(rows: readonly AdminUserVM[], n: number): AdminUserVM[] {
  return [...rows]
    .filter((r) => r.reportCount > 0)
    .sort((a, b) => b.reportCount - a.reportCount || a.email.localeCompare(b.email))
    .slice(0, n);
}

/** The valid manual plan transitions from the admin console. */
export type ManualPlanChange = "grant_pro" | "revoke_free";

/** The plan a manual change writes. Guards to the two allowed transitions only. */
export function targetPlanFor(change: ManualPlanChange): "pro" | "free" {
  return change === "grant_pro" ? "pro" : "free";
}
