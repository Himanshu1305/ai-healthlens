"use client";

import { useEffect, useState, useCallback } from "react";
import { LANG_CODES } from "@/content/i18n/config";

/**
 * useLanguagePreference — Session 4 Task 2. A remembered reading-language choice,
 * stored in localStorage under `rmr_lang_pref`. SSR-safe: server + first client
 * render both start at `null` (nothing paints) so hydration matches exactly and no
 * banner ever flashes before the preference is known. Falls back to "en" (no
 * preference) when unset or unsupported. Supported = LANG_CODES (the native staging
 * languages) plus "hi"; "en" is the neutral "no preference" state.
 *
 * NEVER auto-navigates — it only stores/clears; the UI decides what to offer.
 */
const KEY = "rmr_lang_pref";
const SUPPORTED = new Set<string>([...LANG_CODES, "hi"]);

export function useLanguagePreference(): {
  lang: string;
  ready: boolean;
  setLang: (code: string) => void;
  clearLang: () => void;
} {
  const [state, setState] = useState<{ lang: string; ready: boolean }>({ lang: "en", ready: false });

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(KEY);
    } catch {
      stored = null;
    }
    setState({ lang: stored && SUPPORTED.has(stored) ? stored : "en", ready: true });
  }, []);

  const setLang = useCallback((code: string) => {
    try {
      if (code === "en") window.localStorage.removeItem(KEY);
      else if (SUPPORTED.has(code)) window.localStorage.setItem(KEY, code);
    } catch {
      /* storage unavailable — preference simply is not remembered */
    }
    setState({ lang: SUPPORTED.has(code) ? code : "en", ready: true });
  }, []);

  const clearLang = useCallback(() => {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setState({ lang: "en", ready: true });
  }, []);

  return { lang: state.lang, ready: state.ready, setLang, clearLang };
}
