/**
 * lib/i18n/saved-lang.ts — server only: the language the reader picked earlier
 * (the `rmr_lang_pref` cookie), else English.
 */
import { cookies } from "next/headers";
import { MESSAGE_LOCALES } from "@/lib/i18n";
import { LANG_COOKIE } from "@/lib/i18n/lang-cookie";

export async function savedLocale(): Promise<string> {
  const pref = (await cookies()).get(LANG_COOKIE)?.value;
  return pref && MESSAGE_LOCALES.has(pref) ? pref : "en";
}
