/**
 * lib/auth/consent-gate.ts — the onboarding-consent gate decision (pure, testable).
 *
 * REGRESSIONS finding B: the three privacy consents were built on `/consent`
 * (FIXES4) but were only ever REACHED via the email-confirmation callback, which
 * is unreliable (PKCE — a webmail scanner consumes the one-time code; the user
 * then signs in by password, a path that never touches the callback). Live proof:
 * the founder uploaded reports BEFORE his consent rows were written. So the
 * consents exist and record correctly, but are never PRESENTED on the flow the
 * user walks.
 *
 * This gate closes that hole in the middleware: a signed-in user who has not
 * recorded the required onboarding consent is redirected to `/consent` before
 * they can use any protected surface, regardless of how they authenticated.
 * `/consent` itself is NOT a protected path, so there is no redirect loop.
 */
import { isConsentGatedPath } from "@/lib/auth/routes";

/**
 * Returns the `/consent` redirect target, or null when no gate is needed.
 * `consentComplete` is whether the required `analysis` consent is recorded.
 */
export function consentGateTarget(
  pathname: string,
  hasUser: boolean,
  consentComplete: boolean,
): string | null {
  if (!hasUser) return null; // anonymous → the auth gate handles it
  if (!isConsentGatedPath(pathname)) return null; // /consent, /dashboard, content, etc.
  if (consentComplete) return null; // already consented
  return `/consent?next=${encodeURIComponent(pathname)}`;
}
