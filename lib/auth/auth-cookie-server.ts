import { cookies, headers } from "next/headers";
import { cookieDomainForHost } from "@/lib/auth/cookie-domain";
import { AUTH_COOKIE } from "@/lib/auth/auth-cookie";

/**
 * Server-side setter for the readable signed-in flag (finding 1).
 *
 * The Supabase session cookies are httpOnly (server-readable only), so the
 * browser header CANNOT read them — it reads `rmr_auth` instead. The middleware
 * stamps it on every request, but a server-action login/logout REDIRECT can hand
 * the browser a client-side navigation whose middleware Set-Cookie does not
 * apply, leaving the browser on a stale flag until the next full navigation.
 * So the auth actions that establish or clear the session stamp the flag
 * DIRECTLY, alongside the session cookie — the browser is correct immediately.
 *
 * Never throws (a read-only cookie store is ignored). Scoped to the same
 * registrable domain as the session cookie (apex↔www safe).
 */
export async function stampAuthFlag(signedIn: boolean): Promise<void> {
  try {
    const store = await cookies();
    let domain: string | undefined;
    try {
      const h = await headers();
      domain = cookieDomainForHost(h.get("x-forwarded-host") ?? h.get("host"));
    } catch {
      domain = undefined;
    }
    store.set(AUTH_COOKIE, signedIn ? "1" : "0", {
      ...(domain ? { domain } : {}),
      path: "/",
      sameSite: "lax",
      httpOnly: false, // readable by the client header island — this is the point
      maxAge: 60 * 60 * 24 * 365,
    });
  } catch {
    /* read-only store (a Server Component) — the middleware stamps it instead */
  }
}
