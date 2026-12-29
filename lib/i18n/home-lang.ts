/**
 * lib/i18n/home-lang.ts — which languages have their own homepage (/hi, /ta, …),
 * and small pure helpers shared by middleware, header, selector and sitemap.
 */
export const HOME_LANGS = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"] as const;
export type HomeLang = (typeof HOME_LANGS)[number];

/** Request header the middleware sets so the root layout can print <html lang dir>. */
export const HOME_LANG_HEADER = "x-rmr-home-lang";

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
