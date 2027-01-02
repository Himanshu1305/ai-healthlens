/**
 * Header/footer for the native-language sections (/hi, /ta, … and /<lang>/…).
 *
 * Jan 2027 — the root layout used to read request headers to pick the chrome
 * language, which made every page on the site dynamic (and over Cloudflare's
 * Worker limits). Now the root layout hides its English chrome on language
 * paths, and each app/<lang>/layout.tsx renders the chrome in its own language
 * with its own messages. Everything stays pre-built.
 */
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { homeLangFromPath, isHomeLang } from "@/lib/i18n/home-lang";

/** True when the first path segment is a native-language section. */
export function isLangPath(pathname: string): boolean {
  return isHomeLang(pathname.split("/")[1] ?? "");
}

/** Root layout: hide the English header/footer on /<lang> and /<lang>/… pages. */
export function HideOnLangPaths({ children }: { children: React.ReactNode }) {
  return isLangPath(usePathname() || "/") ? null : <>{children}</>;
}

/** Language layouts: the native homepage brings its own header and footer. */
export function HideOnLangHome({ children }: { children: React.ReactNode }) {
  return homeLangFromPath(usePathname() || "/") ? null : <>{children}</>;
}

/** Sets <html lang dir> for a pre-built native page (the static HTML says "en"). */
export function HtmlLang({ lang, dir }: { lang: string; dir?: string }) {
  useEffect(() => {
    const el = document.documentElement;
    const prev = { lang: el.lang, dir: el.dir };
    el.lang = lang;
    if (dir) el.dir = dir;
    return () => {
      el.lang = prev.lang;
      el.dir = prev.dir;
    };
  }, [lang, dir]);
  return null;
}
