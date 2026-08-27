/**
 * lib/region.ts — region + country resolution.
 *
 * Region is NOT the same thing as locale. Locale controls language/formatting;
 * region controls reference-range defaults, pricing currency, and regulatory
 * copy.
 *
 * Country detection is server-side, free, and has no failure mode: Cloudflare
 * sets the `cf-ipcountry` header on every request at the edge. We do NOT call
 * ipapi.co or any external geolocation service. The detected country is a
 * DEFAULT, never a lock — the user can always override it at registration and in
 * settings.
 */
export type Region = "IN" | "GLOBAL";

export function getRegion(): Region {
  return "GLOBAL";
}

/** Cloudflare's placeholder country codes for unknown / Tor-exit requests. */
const UNKNOWN_COUNTRY_CODES = new Set(["XX", "T1"]);

/**
 * The ISO country code from Cloudflare's `cf-ipcountry` request header, or null
 * when absent or unknown. Never throws. `XX`/`T1` (Cloudflare's unknown/Tor
 * values) are treated as unknown → null.
 */
export function countryFromRequest(req: Request): string | null {
  const raw = req.headers.get("cf-ipcountry");
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!code || UNKNOWN_COUNTRY_CODES.has(code)) return null;
  return code;
}

/**
 * The pricing currency for a country. India → INR; everywhere else (and an
 * unknown/null country) → USD. Never throws.
 */
export function currencyForCountry(country: string | null): "INR" | "USD" {
  return country === "IN" ? "INR" : "USD";
}
