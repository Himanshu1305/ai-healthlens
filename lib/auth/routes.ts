/**
 * lib/auth/routes.ts — route classification for middleware (pure, testable).
 *
 * Protected routes require a session; everything else is public. `/settings`
 * covers `/settings/billing` via the prefix rule.
 */
export const PROTECTED_PATHS = ["/dashboard", "/family", "/settings", "/admin"] as const;

/**
 * 30 Dec 2026 — the onboarding consent is asked at the FIRST UPLOAD, not straight
 * after email confirmation (beta feedback: the screen felt out of place right after
 * "confirm"). These are the surfaces that start processing health data; the
 * dashboard and settings stay open so a new user lands on the welcome first.
 */
export const CONSENT_GATED_PATHS = ["/upload", "/enter-results", "/family", "/admin"] as const;

export function isConsentGatedPath(pathname: string): boolean {
  return CONSENT_GATED_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

/** Build the login redirect target for a blocked protected path. */
export function loginRedirectFor(pathname: string): string {
  return `/login?next=${encodeURIComponent(pathname)}`;
}
