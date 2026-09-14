/**
 * lib/i18n.ts — i18n constants.
 *
 * English only tonight. We use next-intl WITHOUT URL-prefix routing (single
 * locale, clean URLs like `/pricing`). Locale-prefixed routing can be layered
 * on later without changing how copy is authored (everything goes through
 * message keys in `locales/<locale>.json`). Locale !== region (see lib/region).
 */
export const locales = ["en", "hi", "te", "ta", "kn"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** NIGHT4 — locales that ship a `locales/<code>.json` message file the results
 *  page may switch to via the reader's `rmr_lang_pref`. English is the default and
 *  the fallback for every untranslated key (deep-merge in i18n/request.ts). */
export const MESSAGE_LOCALES = new Set<string>(["hi", "te", "ta", "kn"]);
