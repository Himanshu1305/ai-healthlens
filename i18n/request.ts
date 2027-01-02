import { getRequestConfig } from "next-intl/server";
import { defaultLocale, MESSAGE_LOCALES } from "@/lib/i18n";
import en from "../locales/en.json";

/**
 * next-intl request config (no URL routing — single default locale).
 *
 * NIGHT4 — the config now HONOURS an explicitly requested locale. Pages stay on
 * the English default unless a caller asks for another locale via
 * `getTranslations({ locale })` (the results page does this from the reader's
 * `rmr_lang_pref`). Reading a cookie HERE would force every static page dynamic,
 * so we do NOT — the results page (already dynamic) resolves the locale itself and
 * passes it in. English is unaffected: `requestLocale` resolves to `en` for every
 * ordinary render, returning the untouched English messages (byte-identical).
 *
 * For a translated locale we DEEP-MERGE its messages over English, so any key not
 * yet translated falls back to the English string — no missing-key breakage on any
 * surface that is not fully translated yet.
 */
type Messages = typeof en;

function deepMerge(
  base: Record<string, unknown>,
  over: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    if (
      b && typeof b === "object" && !Array.isArray(b) &&
      v && typeof v === "object" && !Array.isArray(v)
    ) {
      out[k] = deepMerge(b as Record<string, unknown>, v as Record<string, unknown>);
    } else if (v !== undefined && v !== null && v !== "") {
      out[k] = v;
    }
  }
  return out;
}

// Jan 2027 — do NOT await `requestLocale` unless no locale was passed in:
// resolving it reads request headers, which made every page on the site
// dynamic (rebuilt per visit → Cloudflare "Worker exceeded resource limits").
// This app has no locale routing, so an explicit `locale` (getTranslations /
// getMessages({ locale })) is the only way a non-English locale is asked for.
export default getRequestConfig(async ({ locale: explicit }) => {
  const requested = explicit;
  const locale = requested && MESSAGE_LOCALES.has(requested) ? requested : defaultLocale;
  if (locale === defaultLocale) {
    return { locale: defaultLocale, messages: en };
  }
  const translated = (await import(`../locales/${locale}.json`)).default as Partial<Messages>;
  const messages = deepMerge(
    en as unknown as Record<string, unknown>,
    translated as unknown as Record<string, unknown>,
  ) as Messages;
  return { locale, messages };
});
