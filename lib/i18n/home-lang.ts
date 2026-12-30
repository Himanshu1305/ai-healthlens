/**
 * lib/i18n/home-lang.ts — which languages have their own homepage (/hi, /ta, …),
 * and small pure helpers shared by middleware, header, selector and sitemap.
 */
export const HOME_LANGS = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"] as const;
export type HomeLang = (typeof HOME_LANGS)[number];

/** Request header the middleware sets so the root layout can print <html lang dir>. */
export const HOME_LANG_HEADER = "x-rmr-home-lang";

/**
 * Dec 2026 — request header for the language of the site chrome (top menu and
 * footer) on pages that are not native homepages. Value: "path:<lang>" for a
 * /<lang>/… page (the whole page is in that language, so <html dir> may flip) or
 * "saved:<lang>" for the reader's own app pages (upload, results), where the saved
 * choice decides the words but the layout direction is left to the page itself.
 */
export const UI_LANG_HEADER = "x-rmr-ui-lang";

/** App pages whose menu/footer follow the reader's saved language. */
const SAVED_LANG_PREFIXES = ["/results/", "/upload", "/dashboard", "/consent", "/feedback"];

/**
 * The chrome language for a request, or null for English. Pure, so middleware
 * and tests share it.
 */
export function uiLangFor(pathname: string, savedLang: string | null | undefined): string | null {
  const first = pathname.split("/")[1] ?? "";
  if (isHomeLang(first) && pathname !== `/${first}` && pathname !== `/${first}/`) return `path:${first}`;
  if (isHomeLang(savedLang) && SAVED_LANG_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) {
    return `saved:${savedLang}`;
  }
  return null;
}

/** Parse the UI_LANG_HEADER value back into its parts (null when absent or forged). */
export function parseUiLang(value: string | null | undefined): { lang: HomeLang; fromPath: boolean } | null {
  const m = /^(path|saved):([a-z]{2})$/.exec(value ?? "");
  if (!m || !isHomeLang(m[2])) return null;
  return { lang: m[2], fromPath: m[1] === "path" };
}

export function isHomeLang(code: string | null | undefined): code is HomeLang {
  return !!code && (HOME_LANGS as readonly string[]).includes(code);
}

/** "/hi" (or "/hi/") → "hi"; every other path → null. */
export function homeLangFromPath(pathname: string): HomeLang | null {
  const code = pathname.replace(/^\//, "").replace(/\/$/, "");
  return isHomeLang(code) ? code : null;
}

export function homeHref(code: string): string {
  return isHomeLang(code) ? `/${code}` : "/";
}

/** BCP-47 value for the lang attribute. */
export function htmlLangFor(code: string): string {
  return code === "pt" ? "pt-BR" : code;
}
