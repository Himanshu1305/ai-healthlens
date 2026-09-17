"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { IndexItem } from "@/content/i18n/index-meta";
import { LANG_NAMES } from "@/content/i18n/hub";
import { LANG_CODES } from "@/content/i18n/config";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";
import { LanguageAvailabilityBanner } from "@/components/LanguageAvailabilityBanner";

/**
 * LangParameterIndex — the /[lang]/parameters index body (LANG_INDEX Task 1).
 * Lists every parameter for one language with a CLIENT-SIDE search (no API call):
 * the input filters the list by native H1 + English test name, case-insensitive.
 * Arabic passes dir="rtl"; the search input inherits the wrapper direction.
 */
export function LangParameterIndex({
  lang,
  dir,
  languageName,
  heading,
  searchPlaceholder,
  noResults,
  items,
  bannerText,
  bannerLink,
  fontClassName = "",
  fontStyle,
}: {
  lang: string;
  dir: "ltr" | "rtl";
  /** Native display name of the language (breadcrumb). */
  languageName: string;
  heading: string;
  searchPlaceholder: string;
  noResults: string;
  items: IndexItem[];
  /** UX FIX 1 — native language-availability banner text + link label. */
  bannerText?: string;
  bannerLink?: string;
  /** FINAL task-4 — the per-language Noto font class, from the server route. */
  fontClassName?: string;
  /** FINAL task-4 — repoints --font-serif/--font-sans to the Noto family. */
  fontStyle?: CSSProperties;
}) {
  const router = useRouter();
  const { setLang } = useLanguagePreference();
  // Session 4 Task 2.3 — every language offered by the picker: English, Hindi,
  // then the native staging languages. Selecting one remembers the choice and
  // navigates to that language's index (English → /parameters).
  const pickerLangs = ["en", "hi", ...LANG_CODES];
  const chooseLanguage = (code: string) => {
    setLang(code);
    router.push(code === "en" ? "/parameters" : `/${code}/parameters`);
  };

  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    // Search the native H1 + the English test name + the slug. The slug carries
    // the American keyword (e.g. "hemoglobin") so "hem" matches even though the
    // test name uses the British spelling "Haemoglobin".
    return items.filter(
      (it) =>
        it.h1.toLowerCase().includes(q) ||
        it.testName.toLowerCase().includes(q) ||
        it.slug.toLowerCase().includes(q),
    );
  }, [query, items]);

  return (
    // D4 single-margin convention: vertical rhythm via space-y (never mt-*).
    <div
      lang={lang}
      dir={dir}
      style={fontStyle}
      className={`${fontClassName} mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-14`}
    >
      {/* Breadcrumb: Home → Languages → [Language] */}
      <nav className="text-sm text-muted" aria-label="Breadcrumb" data-testid="lang-index-breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/languages" className="hover:text-ink">Languages</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">{languageName}</span>
      </nav>

      <h1
        className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="lang-index-h1"
      >
        {heading}
      </h1>

      {/* UX FIX 1 — the "available in 9 languages" invitation, native + RTL-aware. */}
      {bannerText && bannerLink && (
        <LanguageAvailabilityBanner text={bannerText} linkLabel={bannerLink} dir={dir} />
      )}

      {/* Client-side search — first focusable element after the H1. No API. */}
      <div>
        <label className="sr-only" htmlFor="lang-index-search">{searchPlaceholder}</label>
        <input
          id="lang-index-search"
          type="text"
          inputMode="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          data-testid="lang-index-search"
          dir={dir}
          className="w-full rounded-xl border border-hairline bg-surface px-4 py-3 text-base text-ink outline-none placeholder:text-muted focus:border-brand"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted" data-testid="lang-index-no-results">{noResults}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((it) => (
            <li key={it.slug}>
              <Link
                href={`/${lang}/parameters/${it.slug}`}
                data-testid="param-card"
                data-slug={it.slug}
                className="flex h-full flex-col gap-1 rounded-xl border border-hairline bg-surface p-4 hover:border-brand/40"
              >
                <span className="break-words font-medium leading-snug text-ink" data-testid="param-card-native">
                  {it.h1}
                </span>
                <span className="text-sm text-muted">{it.testName}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Session 4 Task 2.3 — change-language picker. Keyboard-accessible native
          <details>; each option remembers the choice and navigates. */}
      <details data-testid="lang-picker" className="rounded-xl border border-hairline bg-surface p-4">
        <summary className="mb-3 cursor-pointer text-sm font-medium text-brand">Change language</summary>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {pickerLangs.map((code) => (
            <li key={code}>
              <button
                type="button"
                onClick={() => chooseLanguage(code)}
                data-testid="lang-picker-option"
                data-lang={code}
                className="w-full rounded-md border border-hairline px-3 py-2 text-left text-sm text-ink hover:border-brand/40"
              >
                <span lang={code} className="font-medium">{LANG_NAMES[code]?.native ?? code}</span>
                <span className="block text-xs text-muted">{LANG_NAMES[code]?.english ?? code}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link href="/languages" className="text-brand hover:underline" data-testid="lang-index-back-languages">
          ← Back to all languages
        </Link>
        <Link href="/parameters" className="text-brand hover:underline" data-testid="lang-index-read-english">
          Read in English
        </Link>
      </div>
    </div>
  );
}
