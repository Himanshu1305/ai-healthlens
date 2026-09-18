/**
 * lib/i18n.ts — i18n constants.
 *
 * English only tonight. We use next-intl WITHOUT URL-prefix routing (single
 * locale, clean URLs like `/pricing`). Locale-prefixed routing can be layered
 * on later without changing how copy is authored (everything goes through
 * message keys in `locales/<locale>.json`). Locale !== region (see lib/region).
 */
export const locales = ["en", "hi", "te", "ta", "kn", "ml", "bn", "ar", "es", "pt"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** NIGHT4 — locales that ship a `locales/<code>.json` message file the results
 *  page may switch to via the reader's `rmr_lang_pref`. English is the default and
 *  the fallback for every untranslated key (deep-merge in i18n/request.ts).
 *  NIGHT6 Task 5 — + ml, bn, ar, es, pt (all 9 reading languages). */
export const MESSAGE_LOCALES = new Set<string>(["hi", "te", "ta", "kn", "ml", "bn", "ar", "es", "pt"]);

/** NIGHT6 Task 5 — right-to-left message locales (Arabic). */
export const RTL_LOCALES = new Set<string>(["ar"]);

/** Text direction for a message locale — "rtl" for Arabic, else "ltr". */
export function localeDir(locale: string): "ltr" | "rtl" {
  return RTL_LOCALES.has(locale) ? "rtl" : "ltr";
}
