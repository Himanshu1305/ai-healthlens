import { getRequestConfig } from "next-intl/server";
import { defaultLocale } from "@/lib/i18n";

/**
 * next-intl request config (no URL routing — single locale).
 * Messages live in `locales/<locale>.json`; every user-facing string is a key.
 */
export default getRequestConfig(async () => {
  const locale = defaultLocale;
  return {
    locale,
    messages: (await import(`../locales/${locale}.json`)).default,
  };
});
