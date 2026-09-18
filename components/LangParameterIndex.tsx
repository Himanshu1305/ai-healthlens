"use client";

import { useCallback, useMemo, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { IndexItem } from "@/content/i18n/index-meta";
import { LANG_NAMES } from "@/content/i18n/hub";
import { LANG_CODES } from "@/content/i18n/config";
import {
  LANG_ACCORDION_LABELS,
  LANG_PANEL_NAMES,
  PANEL_ORDER,
  formatPanelCount,
} from "@/content/i18n/panel-names";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";
import { LanguageAvailabilityBanner } from "@/components/LanguageAvailabilityBanner";
import {
  ParametersBrowser,
  type BrowserGroup,
  type BrowserParam,
} from "@/components/ParametersBrowser";

/**
 * LangParameterIndex — the /[lang]/parameters index body (LANG_INDEX Task 1).
 * Lists every parameter for one language with a CLIENT-SIDE search (no API call):
 * the input filters the list by native H1 + English test name, case-insensitive.
 * Arabic passes dir="rtl"; the search input inherits the wrapper direction.
 *
 * NIGHT6 Task 2 — the list is now the SAME two-level panel accordion as English
 * /parameters (ParametersBrowser: panel cards → parameter lists, multi-open,
 * Expand/Collapse all, filter auto-expands matching panels), with native panel
 * names + labels. The language banner stays above it.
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

  // Search the native H1 + the English test name + the slug. The slug carries
  // the American keyword (e.g. "hemoglobin") so "hem" matches even though the
  // test name uses the British spelling "Haemoglobin". `q` arrives trimmed +
  // lower-cased from the accordion.
  const bySlug = useMemo(() => new Map(items.map((it) => [it.slug, it])), [items]);
  const matchesQuery = useCallback(
    (p: BrowserParam, q: string) => {
      const it = bySlug.get(p.slug);
      if (!it) return false;
      return (
        it.h1.toLowerCase().includes(q) ||
        it.testName.toLowerCase().includes(q) ||
        it.slug.toLowerCase().includes(q)
      );
    },
    [bySlug],
  );

  // Group into the English panel order; an item in two panels (e.g. ESR) shows
  // in both, exactly as on /parameters. Items with no panel go last.
  const groups: BrowserGroup[] = useMemo(() => {
    const names = LANG_PANEL_NAMES[lang] ?? LANG_PANEL_NAMES.es;
    const toParam = (it: IndexItem): BrowserParam => ({ canonical: it.h1, slug: it.slug, aka: [it.testName] });
    const out: BrowserGroup[] = PANEL_ORDER.map((key) => ({
      key,
      name: names[key],
      slug: key,
      params: items.filter((it) => it.panels.includes(key)).map(toParam),
    }));
    const orphans = items.filter((it) => it.panels.length === 0);
    if (orphans.length > 0) {
      out.push({ key: "other", name: "…", slug: "other", params: orphans.map(toParam) });
    }
    return out.filter((g) => g.params.length > 0);
  }, [items, lang]);

  const labels = LANG_ACCORDION_LABELS[lang] ?? LANG_ACCORDION_LABELS.es;
  const countLabel = useCallback((n: number) => formatPanelCount(labels, n), [labels]);
  const hrefFor = useCallback((p: BrowserParam) => `/${lang}/parameters/${p.slug}`, [lang]);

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

      {/* NIGHT6 Task 2 — the English panel accordion, native labels, RTL-aware.
          Client-side filter (data-testid="lang-index-search"), no API. */}
      <div data-testid="lang-index-accordion">
        <ParametersBrowser
          groups={groups}
          locale={{
            dir,
            filterPlaceholder: searchPlaceholder,
            expandAll: labels.expandAll,
            collapseAll: labels.collapseAll,
            noMatch: noResults,
            countLabel,
            hrefFor,
            matches: matchesQuery,
            showPillarLinks: false,
            filterTestId: "lang-index-search",
            noMatchTestId: "lang-index-no-results",
            itemTestId: "param-card",
            itemNameTestId: "param-card-native",
          }}
        />
      </div>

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
