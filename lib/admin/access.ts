/**
 * lib/admin/access.ts — the admin-area gate (pure, testable).
 *
 * The admin dashboard shows business-sensitive aggregates (revenue, signups),
 * so access is gated SERVER-SIDE on the profile plan, read fresh on every
 * request. Only `plan === 'admin'` is admitted — `free`/`pro`/`unlimited` (the
 * founder's plan) and any unknown/null value FAIL CLOSED.
 *
 * The founder account is intentionally `unlimited`, NOT `admin`: `admin` grants
 * the same product entitlements as `unlimited` (see lib/entitlements.ts) PLUS the
 * business dashboard, so it is a strictly higher privilege. It is granted
 * deliberately in Studio (service role bypasses the plan guard) — never auto-
 * assigned — so a paying/unlimited user is never silently given business
 * visibility. To view the dashboard the founder flips a dedicated account (or
 * their own) to `plan='admin'`.
 */
export type AdminGate = "redirect-login" | "redirect-dashboard" | "allow";

/** Only the 'admin' plan may access the admin area. Fails closed. */
export function canAccessAdmin(plan: string | null | undefined): boolean {
  return plan === "admin";
}

/**
 * The gate decision for an /admin request. Unauthenticated → sign-in; an
 * authenticated non-admin → the normal dashboard (never a hint that /admin
 * exists); an admin → allowed. Because the plan is read per request, a plan that
 * changes from admin→free takes effect on the NEXT navigation (not mid-page).
 */
export function adminGate(
  isAuthenticated: boolean,
  plan: string | null | undefined,
): AdminGate {
  if (!isAuthenticated) return "redirect-login";
  return canAccessAdmin(plan) ? "allow" : "redirect-dashboard";
}
