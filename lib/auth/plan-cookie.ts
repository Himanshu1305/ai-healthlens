/**
 * lib/auth/plan-cookie.ts — the readable plan bridge for the header (Phase 1).
 *
 * WHY THIS EXISTS. The header must show a Pro tag to paid users and an Admin
 * link to admins. The plan lives server-side (profiles.plan), but the global
 * SiteHeader is a STATIC server component in the root layout (making it dynamic
 * would break the content site's build-time file reads on Workers), and the
 * FIXES3 finding forbids the header ever reading auth via a client-side network
 * call (`getUser()` raced hydration and flashed the wrong state).
 *
 * THE FIX — identical shape to `rmr_auth` (lib/auth/auth-cookie.ts): the
 * middleware, which already resolves the authoritative session on every request,
 * ALSO reads the plan server-side and writes it into this small, NON-httpOnly,
 * readable cookie. The client header island reads it SYNCHRONOUSLY (no network,
 * no race) to decide whether to paint the Pro tag / Admin link.
 *
 * This cookie GRANTS and GATES nothing: every real authorization is server-side
 * (adminGate re-checks the plan per request; RLS guards the data). A user who
 * forges `rmr_plan=admin` only reveals a link that redirects them straight back
 * out — exactly the `rmr_auth` threat model. It FAILS CLOSED: absent / unknown /
 * empty → `free` → no Pro tag, no Admin link.
 */
import { isPaid } from "@/lib/entitlements";
import { canAccessAdmin } from "@/lib/admin/access";

/** The readable plan cookie name. */
export const PLAN_COOKIE = "rmr_plan";

/**
 * Parse the plan out of a raw `document.cookie` (or Cookie header) string.
 * Returns the plan token when present, or `null` when absent (state unknown, or
 * signed out — the middleware writes an empty value, which reads as null here).
 */
export function parsePlanCookie(
  cookieString: string | null | undefined,
): string | null {
  if (!cookieString) return null;
  const m = cookieString.match(
    new RegExp(`(?:^|;\\s*)${PLAN_COOKIE}=([a-z]+)(?:;|$)`),
  );
  if (!m) return null;
  return m[1];
}

/**
 * Should the Pro tag show for this plan? Any paid plan (pro / unlimited /
 * admin) → yes. free / null / unknown → no (fails closed via `isPaid`). The
 * tag is a plan indicator, never a critical-medical status, so it uses the
 * botanical accent and NEVER the critical-red token (Phase 1.1).
 */
export function proTagVisible(plan: string | null | undefined): boolean {
  return isPaid(plan);
}

/**
 * Should the Admin link show? ONLY the admin plan (fails closed via
 * `canAccessAdmin`). An ordinary user must never see that the route exists
 * (Phase 1.2) — the link is not rendered at all, not merely CSS-hidden.
 */
export function adminLinkVisible(plan: string | null | undefined): boolean {
  return canAccessAdmin(plan);
}
