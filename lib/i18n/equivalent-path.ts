/**
 * lib/i18n/equivalent-path.ts — NIGHT5 Task 3. Pure helper for the language
 * selector: given the current pathname and a target language code, return the URL
 * of the equivalent page in that language, or null when the current page has no
 * language-specific equivalent (results page, homepage, articles, …) — in which
 * case the selector just records the preference and stays put.
 *
 * The only routes with per-language variants are the parameter DETAIL pages
 * (`/parameters/[slug]` ↔ `/[lang]/parameters/[slug]`) and the parameter INDEX
 * (`/parameters` ↔ `/[lang]/parameters`). English has no prefix; every other
 * language sits under `/[code]/…`.
 */

/** The selector's display order: English first, then the 9 translated languages. */
export const LANGUAGE_ORDER = ["en", "hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"] as const;
export type LanguageCode = (typeof LANGUAGE_ORDER)[number];

const PREFIXED = ["hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"] as const;
const PREFIX_RE = PREFIXED.join("|");

/** Parse a pathname into the shape the selector can re-target, or null. */
function parse(pathname: string): { kind: "detail"; slug: string } | { kind: "index" } | null {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  // Language-prefixed parameter detail: /hi/parameters/hemoglobin
  let m = clean.match(new RegExp(`^/(?:${PREFIX_RE})/parameters/([^/]+)$`));
  if (m) return { kind: "detail", slug: m[1] };
  // English parameter detail: /parameters/hemoglobin (NOT /parameters/x/languages)
  m = clean.match(/^\/parameters\/([^/]+)$/);
  if (m) return { kind: "detail", slug: m[1] };
  // Parameter index (prefixed or English)
  if (new RegExp(`^/(?:${PREFIX_RE})/parameters$`).test(clean) || clean === "/parameters") {
    return { kind: "index" };
  }
  return null;
}

/** Build the parameter DETAIL url for a code + slug. */
function detailUrl(code: string, slug: string): string {
  return code === "en" ? `/parameters/${slug}` : `/${code}/parameters/${slug}`;
}

/** Build the parameter INDEX url for a code. */
function indexUrl(code: string): string {
  return code === "en" ? "/parameters" : `/${code}/parameters`;
}

/**
 * The equivalent path for `code`, or null when the current page has no
 * per-language variant. Returns null when the target equals the current path
 * (already there — nothing to navigate).
 */
export function languageEquivalentPath(pathname: string, code: string): string | null {
  const parsed = parse(pathname);
  if (!parsed) return null;
  const target = parsed.kind === "detail" ? detailUrl(code, parsed.slug) : indexUrl(code);
  const current = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return target === current ? null : target;
}

/**
 * NAV_UX Fix 4 — should the language selector be shown on this route? It only
 * does something on the parameter INDEX and DETAIL pages (English + prefixed),
 * where it sets the preference / navigates to the language variant. Everywhere
 * else (home, /languages, /conditions, /patterns, /systems, /about, /pricing,
 * /results, /share, …) it is a no-op, so it is hidden. This is a route predicate,
 * not a page-by-page exclusion list: it reuses the same `parse` that decides
 * whether a language equivalent exists at all.
 */
export function isLanguageSwitchableRoute(pathname: string): boolean {
  return parse(pathname) !== null;
}

/** The current language code implied by a pathname (for showing "current"). */
export function currentLanguageFromPath(pathname: string): LanguageCode {
  const clean = pathname.split(/[?#]/)[0];
  const m = clean.match(new RegExp(`^/(${PREFIX_RE})(?:/|$)`));
  return (m ? (m[1] as LanguageCode) : "en");
}
