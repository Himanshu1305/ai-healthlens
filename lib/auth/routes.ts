/**
 * lib/auth/routes.ts — route classification for middleware (pure, testable).
 *
 * Protected routes require a session; everything else is public. `/settings`
 * covers `/settings/billing` via the prefix rule.
 */
export const PROTECTED_PATHS = ["/dashboard", "/family", "/settings", "/admin"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

/** Build the login redirect target for a blocked protected path. */
export function loginRedirectFor(pathname: string): string {
  return `/login?next=${encodeURIComponent(pathname)}`;
}
