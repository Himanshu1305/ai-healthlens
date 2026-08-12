/**
 * lib/i18n.ts — i18n constants.
 *
 * English only tonight. We use next-intl WITHOUT URL-prefix routing (single
 * locale, clean URLs like `/pricing`). Locale-prefixed routing can be layered
 * on later without changing how copy is authored (everything goes through
 * message keys in `locales/<locale>.json`). Locale !== region (see lib/region).
 */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
