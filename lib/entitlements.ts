/**
 * lib/entitlements.ts — the single source of truth for what each plan unlocks.
 *
 * Every gate in the app reads from here. No component may check `plan === 'pro'`
 * inline — call `entitlementsFor(plan)` (or a helper below) instead, so the
 * gating line lives in exactly one place.
 *
 * The commercial model (Session B):
 *   - free       — 1 report per calendar month (UTC) + the doctor-visit PDF;
 *                  other interpretation + tools locked. (Jan 2027; was 2 EVER.)
 *                  Guests without an account get 1 report to try.
 *   - pro        — unlimited reports; everything unlocked; up to 4 family members.
 *   - unlimited  — same entitlements as pro (the price differs, not the access).
 *   - admin      — same as unlimited (internal).
 *
 * SAFETY: entitlements NEVER gate a user's own numbers, units, ranges, flags,
 * trend arrows, or any critical/urgent-care message. Those are always visible.
 * Only interpretation and tools are gated. See PROJECT_CONTEXT / Session B.
 *
 * An UNKNOWN plan value FAILS CLOSED to `free` entitlements — a typo or a future
 * plan string never accidentally unlocks a paid feature.
 */

import { isBetaActive } from "@/lib/beta";

export type Plan = "free" | "pro" | "unlimited" | "admin";

export interface Entitlements {
  /** Maximum reports per `reportsPeriod`. `null` = unlimited. */
  maxReports: number | null;
  /** "month" = counted per calendar month (UTC); "ever" = all stored reports. */
  reportsPeriod: "month" | "ever";
  /** The cross-report trend summary — "what this pattern means". */
  trendInsights: boolean;
  /** Comparison-derived, cross-report doctor questions. */
  comparisonQuestions: boolean;
  /** The downloadable/printable doctor-visit summary PDF. */
  doctorVisitPdf: boolean;
  /** The grounded results assistant. */
  assistant: boolean;
  /** How many family members may be added. `0` = feature not available. */
  familyMembers: number;
  /** Retest reminder emails. */
  retestReminders: boolean;
}

const FREE_ENTITLEMENTS: Entitlements = {
  maxReports: 1,
  reportsPeriod: "month",
  trendInsights: false,
  comparisonQuestions: false,
  // Jan 2027 — the doctor PDF is free: it costs almost nothing and every copy a
  // doctor sees shows them ReadMyReport.
  doctorVisitPdf: true,
  assistant: false,
  familyMembers: 0,
  retestReminders: false,
};

/** pro / unlimited / admin all share the full entitlement set. */
const PAID_ENTITLEMENTS: Entitlements = {
  maxReports: null,
  reportsPeriod: "ever",
  trendInsights: true,
  comparisonQuestions: true,
  doctorVisitPdf: true,
  assistant: true,
  familyMembers: 4,
  retestReminders: true,
};

const ENTITLEMENTS: Record<Plan, Entitlements> = {
  free: FREE_ENTITLEMENTS,
  pro: PAID_ENTITLEMENTS,
  unlimited: PAID_ENTITLEMENTS,
  admin: PAID_ENTITLEMENTS,
};

const KNOWN_PLANS: ReadonlySet<string> = new Set<Plan>([
  "free",
  "pro",
  "unlimited",
  "admin",
]);

const PAID_PLANS: ReadonlySet<string> = new Set<Plan>([
  "pro",
  "unlimited",
  "admin",
]);

/**
 * The entitlements for a plan. An unknown/null/undefined plan value fails closed
 * to `free` — it never unlocks a paid feature. Returns a frozen shared object;
 * callers must not mutate it.
 */
export function entitlementsFor(plan: string | null | undefined): Entitlements {
  const key = plan ?? "free";
  return KNOWN_PLANS.has(key) ? ENTITLEMENTS[key as Plan] : FREE_ENTITLEMENTS;
}

/** Is this a paying plan? Fails closed: unknown/null → not paid. */
export function isPaid(plan: string | null | undefined): boolean {
  return PAID_PLANS.has(plan ?? "free");
}

/**
 * What a SIGNED-IN account can actually use right now. Same as
 * `entitlementsFor`, except during the Friends & Family beta (lib/beta.ts),
 * when every account gets the paid features. Use this for gates; keep
 * `entitlementsFor` for showing what each plan includes (pricing).
 */
export function effectiveEntitlementsFor(
  plan: string | null | undefined,
  now: Date = new Date(),
): Entitlements {
  return isBetaActive(now) ? PAID_ENTITLEMENTS : entitlementsFor(plan);
}

/** Signed-in access to the Pro features right now (paid plan or beta). */
export function hasProAccess(plan: string | null | undefined, now: Date = new Date()): boolean {
  return isPaid(plan) || isBetaActive(now);
}

/** Upload limit check for a signed-in account, beta-aware. */
export function canUploadReportNow(
  plan: string | null | undefined,
  currentCount: number,
  now: Date = new Date(),
): boolean {
  const max = effectiveEntitlementsFor(plan, now).maxReports;
  if (max === null) return true;
  return currentCount < max;
}

/**
 * May a user on `plan` who already stores `currentCount` reports upload another?
 * `null` maxReports (paid) always may. The limit is INCLUSIVE of stored reports:
 * a free user with 2 reports is AT the limit and may not upload a 3rd.
 */
export function canUploadReport(
  plan: string | null | undefined,
  currentCount: number,
): boolean {
  const max = entitlementsFor(plan).maxReports;
  if (max === null) return true;
  return currentCount < max;
}

/**
 * Start of the window the report limit counts over, as an ISO string, or null
 * to count every stored report. Free accounts count the current calendar month
 * (UTC). Beta-aware callers pass the same `now`.
 */
export function reportCountSince(
  plan: string | null | undefined,
  now: Date = new Date(),
): string | null {
  if (entitlementsFor(plan).reportsPeriod !== "month") return null;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}
