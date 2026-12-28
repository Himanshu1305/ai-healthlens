/**
 * lib/i18n/lang-cookie.ts — the `rmr_lang_pref` cookie, written in the browser
 * the moment a language is picked. Server pages (upload, results) and the `/`
 * redirect in middleware read it. English clears it.
 */
export const LANG_COOKIE = "rmr_lang_pref";

export function writeLangCookie(code: string): void {
  if (typeof document === "undefined") return;
  document.cookie =
    code && code !== "en"
      ? `${LANG_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`
      : `${LANG_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
