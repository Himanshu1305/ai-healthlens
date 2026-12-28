"use client";

import { useEffect } from "react";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";
import type { HomeLang } from "@/lib/i18n/home-lang";

/**
 * Two browser-only jobs on a native homepage:
 *  1. keep <html lang dir> right after client-side navigation (the server sets it
 *     on a full load), and put it back on leaving;
 *  2. when someone taps "upload" here, remember this language, so the upload and
 *     "reading your report" screens match the page they came from.
 */
export function NativeLangEffects({ lang, htmlLang, dir }: { lang: HomeLang; htmlLang: string; dir: string }) {
  const { setLang } = useLanguagePreference();

  useEffect(() => {
    const el = document.documentElement;
    el.lang = htmlLang;
    el.dir = dir;
    return () => {
      el.lang = "en";
      el.removeAttribute("dir");
    };
  }, [htmlLang, dir]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href="/upload"]')) setLang(lang);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [lang, setLang]);

  return null;
}
