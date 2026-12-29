"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Globe, ChevronDown, Check } from "lucide-react";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";
import { LANGUAGE_ORDER, languageEquivalentPath, currentLanguageFromPath } from "@/lib/i18n/equivalent-path";
import { homeHref, homeLangFromPath } from "@/lib/i18n/home-lang";

/**
 * LanguageSelector — NIGHT5 Task 3. A user-facing switcher for the 10 languages
 * (English + 9). Selecting a language:
 *   1. records the preference in localStorage (rmr_lang_pref, existing convention),
 *   2. navigates to the equivalent page in that language when one exists (parameter
 *      detail/index), otherwise stays put — the results page reads rmr_lang_pref
 *      for its own i18n switch (Night 4), so staying + recording is enough there.
 *
 * On a homepage ("/" or /hi, /ta, …) picking a language opens that language's
 * homepage (full load, so <html lang dir> and fonts are right).
 *
 * Native names only (no flags). Client-only; SSR renders the trigger with the
 * path-implied language so there is no hydration flash before the stored
 * preference loads. RTL-safe: this is a plain button + list, no directional layout.
 */
const NAMES: Record<string, string> = {
  en: "English", hi: "हिंदी", te: "తెలుగు", kn: "ಕನ್ನಡ", ml: "മലയാളം",
  ta: "தமிழ்", es: "Español", pt: "Português", bn: "বাংলা", ar: "العربية",
};

export function LanguageSelector({
  variant = "nav",
  onChoose,
  label = "Choose language",
}: {
  /** Accessible name, in the page's language. */
  label?: string;
  variant?: "nav" | "block";
  /** Called after a language is chosen (e.g. to close a mobile menu). */
  onChoose?: () => void;
}) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { lang, ready, setLang } = useLanguagePreference();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Before the stored preference loads, reflect the language implied by the URL.
  // A homepage IS a language, so there the page wins over the stored choice.
  const homeLang = homeLangFromPath(pathname);
  const onHome = pathname === "/" || homeLang !== null;
  // Dec 2026 — a /<lang>/… page IS that language too, so the URL wins there as well.
  const pathLang = currentLanguageFromPath(pathname);
  const active = onHome ? (homeLang ?? "en") : pathLang !== "en" ? pathLang : ready ? lang : pathLang;

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const choose = (code: string) => {
    setLang(code); // persist (removes the key for "en")
    setOpen(false);
    if (onHome) {
      onChoose?.();
      if (code !== active) window.location.assign(homeHref(code));
      return;
    }
    const target = languageEquivalentPath(pathname, code);
    if (target) router.push(target);
    // No equivalent (results/home/etc.) → stay; the results page picks up the
    // preference itself. router.refresh() lets a server page re-read the cookie
    // that LangCookieSync will mirror.
    else router.refresh();
    onChoose?.();
  };

  return (
    <div className={variant === "nav" ? "relative" : "relative inline-block"} ref={ref}>
      <button
        type="button"
        data-testid="language-selector"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 text-muted hover:text-ink"
      >
        <Globe className="size-4 shrink-0" aria-hidden />
        <span lang={active} data-testid="language-selector-current">{NAMES[active] ?? "English"}</span>
        <ChevronDown className="size-4" aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          data-testid="language-selector-menu"
          className="absolute end-0 top-full z-40 max-h-80 w-44 translate-y-2 overflow-y-auto rounded-xl border border-hairline bg-surface py-2 shadow-sm"
        >
          {LANGUAGE_ORDER.map((code) => (
            <button
              key={code}
              type="button"
              role="menuitemradio"
              aria-checked={active === code}
              data-testid={`language-option-${code}`}
              onClick={() => choose(code)}
              className="flex w-full items-center justify-between gap-2 px-4 py-2 text-start text-sm text-ink hover:bg-paper"
            >
              <span lang={code}>{NAMES[code]}</span>
              {active === code && <Check className="size-4 shrink-0 text-brand" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
