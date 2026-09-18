"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";
import { MESSAGE_LOCALES } from "@/lib/i18n";

/**
 * LangCookieSync — NIGHT4. The reader's language preference lives in localStorage
 * (`rmr_lang_pref`, client-only). Server components (the results page) render the
 * Hindi copy by reading that preference from a COOKIE, so this tiny client
 * component mirrors localStorage → cookie and asks the server to re-render when it
 * changed. It paints nothing.
 *
 * - English / unset clears the cookie, so the server renders the untouched English
 *   path (byte-identical) — no cookie, no switch.
 * - It refreshes at most once per genuine change (guarded by a ref), so there is no
 *   render loop; when the cookie already matches, it does nothing.
 */
const KEY = "rmr_lang_pref";

function readCookie(): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(/(?:^|;\s*)rmr_lang_pref=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export function LangCookieSync() {
  const { lang, ready } = useLanguagePreference();
  const router = useRouter();
  const lastSynced = useRef<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    // Switchable message locales (all 9 reading languages); everything else → English.
    const desired = MESSAGE_LOCALES.has(lang) ? lang : "";
    const current = readCookie();
    if (current === desired) {
      lastSynced.current = desired;
      return;
    }
    if (lastSynced.current === desired) return; // already handled this value
    lastSynced.current = desired;
    if (desired) {
      document.cookie = `${KEY}=${desired}; path=/; max-age=31536000; samesite=lax`;
    } else {
      document.cookie = `${KEY}=; path=/; max-age=0; samesite=lax`;
    }
    // Re-render the server tree so getTranslations picks up the new cookie locale.
    router.refresh();
  }, [lang, ready, router]);

  return null;
}
