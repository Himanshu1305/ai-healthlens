"use client";

import { useEffect, useState, useCallback } from "react";
import { LANG_CODES } from "@/content/i18n/config";
import { writeLangCookie } from "@/lib/i18n/lang-cookie";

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
/** Broadcast so every mounted instance of the hook sees a change made by another. */
const CHANGE_EVENT = "rmr:lang-pref";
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
    // Keep every mounted instance in step (e.g. the header selector and the
    // homepage hero) when the preference changes anywhere on the page.
    const onChange = (e: Event) => {
      const code = (e as CustomEvent<string>).detail;
      setState({ lang: code && SUPPORTED.has(code) ? code : "en", ready: true });
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  const setLang = useCallback((code: string) => {
    try {
      if (code === "en") window.localStorage.removeItem(KEY);
      else if (SUPPORTED.has(code)) window.localStorage.setItem(KEY, code);
    } catch {
      /* storage unavailable — preference simply is not remembered */
    }
    // The cookie is written at the moment of picking, on every page, so the
    // upload page and the "/" redirect see the choice straight away.
    if (code === "en" || SUPPORTED.has(code)) writeLangCookie(code);
    setState({ lang: SUPPORTED.has(code) ? code : "en", ready: true });
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: code }));
  }, []);

  const clearLang = useCallback(() => {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    writeLangCookie("en");
    setState({ lang: "en", ready: true });
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: "en" }));
  }, []);

  return { lang: state.lang, ready: state.ready, setLang, clearLang };
}
