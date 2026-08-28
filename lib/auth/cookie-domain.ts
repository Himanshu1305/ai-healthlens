/**
 * lib/auth/cookie-domain.ts — the registrable-domain rule for auth cookies.
 *
 * WHY THIS EXISTS (the session-persistence bug). Both `readmyreport.com` and
 * `www.readmyreport.com` are bound to the same Cloudflare Worker with NO
 * canonicalising redirect between them (verified: both return 200, no
 * Location). A session cookie set with no `domain` attribute is HOST-ONLY —
 * a cookie written on `readmyreport.com` is never sent to
 * `www.readmyreport.com`, and vice versa. Because `NEXT_PUBLIC_APP_URL` is the
 * apex, email/confirmation/reset links land on the apex while a visitor may be
 * on `www` (or the reverse), so the user signs in, crosses hostnames, and
 * appears signed out. This is the reported "later I'm not shown as signed in".
 *
 * THE FIX. When the request host is under the `readmyreport.com` registrable
 * domain, scope the auth cookie to `.readmyreport.com` so it is valid on BOTH
 * the apex and `www`. Everywhere else (the `*.workers.dev` staging host and
 * `localhost`) we MUST leave the cookie host-only:
 *   - `.workers.dev` is a public suffix — browsers reject a cookie scoped to it.
 *   - `localhost` needs a host-only cookie.
 * Returning `undefined` for those hosts preserves the exact prior behaviour, so
 * the change is purely additive and can never reject a cookie (which is what
 * would log a user out). Works on all three live hostnames.
 */

/** The production registrable domain (kept in sync with brand.productionUrl). */
const REGISTRABLE_DOMAIN = "readmyreport.com";

/**
 * The cookie `domain` attribute for a given request host, or `undefined` to
 * leave the cookie host-only. Never throws. Accepts a raw Host header (may
 * include a port) or a bare hostname.
 */
export function cookieDomainForHost(
  host: string | null | undefined,
): string | undefined {
  if (!host) return undefined;
  // Strip any port, lower-case, trim.
  const hostname = host.trim().toLowerCase().split(":")[0];
  if (!hostname) return undefined;

  if (
    hostname === REGISTRABLE_DOMAIN ||
    hostname.endsWith(`.${REGISTRABLE_DOMAIN}`)
  ) {
    // A leading dot makes the cookie valid on the apex AND every subdomain
    // (apex + www), which is exactly the apex/www split we are fixing.
    return `.${REGISTRABLE_DOMAIN}`;
  }

  // workers.dev, localhost, previews, anything else → host-only (unchanged).
  return undefined;
}
