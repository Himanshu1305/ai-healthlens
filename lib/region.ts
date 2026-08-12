/**
 * lib/region.ts — region resolution stub.
 *
 * Region is NOT the same thing as locale. Locale controls language/formatting;
 * region controls things like reference-range defaults, pricing currency, and
 * regulatory copy. Tonight this is a stub defaulting to "GLOBAL"; later it will
 * derive from the request (Cloudflare `cf.country`, user profile.country_code).
 */
export type Region = "IN" | "GLOBAL";

export function getRegion(): Region {
  return "GLOBAL";
}
