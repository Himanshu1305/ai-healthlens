/**
 * lib/auth/auth-cookie.ts — the readable signed-in-state bridge (finding 1).
 *
 * WHY THIS EXISTS. The header's signed-in state was determined by a client-side
 * `supabase.auth.getUser()` call on mount — a NETWORK round-trip to Supabase that
 * validates the token. While it is in flight the island rendered the "Sign in"
 * link (its `!ready` fallback), so a signed-in user saw "Sign in" for the whole
 * (flaky, hundreds-of-ms) window. That is the reported bug.
 *
 * THE FIX. The middleware already reads the authoritative session on EVERY
 * request (`updateSession` → `getUser`). It writes the result into a small,
 * NON-httpOnly, readable cookie here. The client island reads that cookie
 * SYNCHRONOUSLY (no network, no race) to decide its first render, so it never
 * falls back to "Sign in" while loading. `onAuthStateChange` keeps it live after.
 *
 * This is a purposely non-sensitive 0/1 flag — it grants nothing and gates
 * nothing (all real authz is server-side / RLS). It only tells the header which
 * label to paint. It is scoped to the same registrable domain as the session
 * cookie (see lib/auth/cookie-domain) so it survives the apex/www split too.
 */

/** The readable signed-in flag cookie name. */
export const AUTH_COOKIE = "rmr_auth";

/** How the header should render, derived purely from what is known. */
export type AuthView = "signed-in" | "signed-out" | "loading";

/**
 * Parse the readable flag out of a raw `document.cookie` (or a Cookie header)
 * string. Returns `true`/`false` when the flag is present, or `null` when it is
 * absent (state unknown — e.g. during SSR before any request set it).
 */
export function parseAuthCookie(
  cookieString: string | null | undefined,
): boolean | null {
  if (!cookieString) return null;
  const m = cookieString.match(
    new RegExp(`(?:^|;\\s*)${AUTH_COOKIE}=([01])(?:;|$)`),
  );
  if (!m) return null;
  return m[1] === "1";
}

/**
 * Decide the header view from what the island currently knows.
 *
 * The invariant that fixes finding 1: a not-yet-ready state is `loading`, NEVER
 * `signed-out`. The island renders a neutral placeholder for `loading` — it must
 * never default to the "Sign in" link while it does not yet know.
 */
export function decideAuthView(state: {
  ready: boolean;
  signedIn: boolean;
}): AuthView {
  if (!state.ready) return "loading";
  return state.signedIn ? "signed-in" : "signed-out";
}

/**
 * The initial island state for a client render, from the readable cookie.
 * When the cookie is present the very first render is already correct (ready),
 * so a signed-in user never sees the "Sign in" fallback. When absent we stay in
 * the neutral `loading` state until the mount effect confirms.
 */
export function initialAuthState(cookieString: string | null | undefined): {
  ready: boolean;
  signedIn: boolean;
} {
  const flag = parseAuthCookie(cookieString);
  if (flag === null) return { ready: false, signedIn: false };
  return { ready: true, signedIn: flag };
}
