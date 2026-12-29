/**
 * lib/upload/gate.ts — the upload report-limit gate (pure decision).
 *
 * The DB read (how many reports a user stores) lives in the route/page; this
 * module decides, from a plan + a count, whether another upload is allowed and,
 * if not, the exact 402 body the UI renders. Keeping it pure makes the gate
 * unit-testable without a database.
 */
import { canUploadReport, canUploadReportNow, entitlementsFor } from "@/lib/entitlements";

/** The structured 402 body — never a 500, never a silent failure. */
export interface ReportLimitBody {
  error: "report_limit_reached";
  limit: number;
  plan: string;
}

export interface UploadGateResult {
  allowed: boolean;
  /** Present only when blocked. */
  body?: ReportLimitBody;
}

/** The effective plan label for gating — an unknown plan reads as 'free'. */
export function effectivePlanLabel(plan: string | null | undefined): string {
  const p = plan ?? "free";
  return p === "pro" || p === "unlimited" || p === "admin" ? p : "free";
}

/**
 * May a user on `plan` who already stores `currentCount` reports upload another?
 * Returns `{ allowed: true }` or `{ allowed: false, body }` with the 402 body.
 */
export function evaluateUploadGate(
  plan: string | null | undefined,
  currentCount: number,
  opts: { signedIn?: boolean; now?: Date } = {},
): UploadGateResult {
  // Signed-in accounts get the Friends & Family beta lift; guests keep the
  // free try-it limit (sign up free to unlock the beta).
  const ok = opts.signedIn
    ? canUploadReportNow(plan, currentCount, opts.now)
    : canUploadReport(plan, currentCount);
  if (ok) return { allowed: true };
  const ent = entitlementsFor(plan);
  return {
    allowed: false,
    body: {
      error: "report_limit_reached",
      // free's maxReports is always a number here (paid plans never block).
      limit: ent.maxReports ?? 0,
      plan: effectivePlanLabel(plan),
    },
  };
}

/** The cookie that meters anonymous (signed-out) uploads across a browser. */
export const GUEST_UPLOAD_COOKIE = "rmr_anon_reports";

/** Parse the guest upload count from a raw cookie value (defensive). */
export function parseGuestCount(raw: string | null | undefined): number {
  const n = Number.parseInt(raw ?? "0", 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
