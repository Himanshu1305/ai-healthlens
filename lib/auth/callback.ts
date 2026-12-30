/**
 * lib/auth/callback.ts — pure decision logic for the email-confirmation callback.
 * Kept separate from the route handler so it is fully unit-testable.
 *
 * Since OAuth and magic-link sign-in were removed (email + password only), the
 * only thing that reaches /auth/callback is the signup EMAIL CONFIRMATION link.
 */
import { sanitizeNext } from "./redirect";
import { isConsentGatedPath } from "./routes";

export interface CallbackDecisionInput {
  code: string | null;
  next: string | null;
  exchangeOk: boolean;
  profileExists: boolean;
  /**
   * Whether the user has RECORDED the onboarding consent (finding G / Phase 5).
   * This is the correct signal for "show the consent screen": `profileExists` was
   * a broken proxy — the callback WAITS for the profiles trigger, so it is already
   * true for a brand-new user and the consent screen was skipped. When provided,
   * this takes precedence: a user who has not consented is routed to /consent,
   * regardless of whether their profile row exists. Optional so existing callers
   * (and unit tests) keep the prior profileExists behaviour.
   */
  consentComplete?: boolean;
  /**
   * True when the request arrived from an email confirmation link — i.e. it
   * carried a `code` or a `token_hash`. In that case Supabase has ALREADY
   * verified the email (that is what confirmed the account), so a failure to
   * establish the session here is NOT "something went wrong signing in": the
   * account is confirmed and the user simply needs to sign in. We show a calm,
   * accurate message (BUG 2) rather than the alarming auth error. This also
   * covers a link clicked twice (the second click's one-time code is already
   * spent) — it must not error.
   */
  confirmationContext?: boolean;
}

/** Returns the path to redirect to after the auth callback runs its I/O. */
export function decideCallbackRedirect(input: CallbackDecisionInput): string {
  const safeNext = sanitizeNext(input.next); // defaults to /dashboard

  // Session established → land the user signed in. A user who has not recorded
  // their onboarding consent is routed to /consent FIRST (finding G). We prefer
  // the real `consentComplete` signal; when it is not supplied we fall back to the
  // legacy `profileExists` proxy (kept for existing callers/tests).
  if (input.exchangeOk) {
    const consentDone = input.consentComplete ?? input.profileExists;
    // 30 Dec 2026 — consent is asked at the first upload: only a next that starts
    // processing data goes through /consent; the dashboard welcome comes first.
    return consentDone || !isConsentGatedPath(safeNext.split("?")[0])
      ? safeNext
      : `/consent?next=${encodeURIComponent(safeNext)}`;
  }

  // Session NOT established. If this came from a confirmation link, the email is
  // already confirmed — say so calmly and send them to sign in.
  if (input.confirmationContext) {
    return "/login?message=email_confirmed";
  }

  // No credential at all (a bare/garbled callback hit) — a genuine failure.
  return "/login?error=auth_failed";
}
