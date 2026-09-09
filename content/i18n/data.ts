/**
 * content/i18n/data.ts — aggregate the native staging-language pages + helpers.
 * Staging pages are hidden in production by filterPublished (isPublished).
 */
import { filterPublished } from "@/lib/publish";
import { LANG_CONFIG } from "@/content/i18n/config";
import type { LangParameterPage, LangLabels } from "@/content/i18n/types";
import { TE_PAGES, TE_LABELS } from "@/content/i18n/te";
import { KN_PAGES, KN_LABELS } from "@/content/i18n/kn";
import { ML_PAGES, ML_LABELS } from "@/content/i18n/ml";
import { TA_PAGES, TA_LABELS } from "@/content/i18n/ta";
import { ES_PAGES, ES_LABELS } from "@/content/i18n/es";
import { PT_PAGES, PT_LABELS } from "@/content/i18n/pt";
import { BN_PAGES, BN_LABELS } from "@/content/i18n/bn";
import { AR_PAGES, AR_LABELS } from "@/content/i18n/ar";

export type { LangParameterPage, LangLabels } from "@/content/i18n/types";
export { LANG_CONFIG, LANG_CODES } from "@/content/i18n/config";

const PAGES: Record<string, LangParameterPage[]> = { te: TE_PAGES, kn: KN_PAGES, ml: ML_PAGES, ta: TA_PAGES, es: ES_PAGES, pt: PT_PAGES, bn: BN_PAGES, ar: AR_PAGES };
const LABELS: Record<string, LangLabels> = { te: TE_LABELS, kn: KN_LABELS, ml: ML_LABELS, ta: TA_LABELS, es: ES_LABELS, pt: PT_LABELS, bn: BN_LABELS, ar: AR_LABELS };

export function langLabels(lang: string): LangLabels | null {
  return LABELS[lang] ?? null;
}

/** All pages for a language (unfiltered — used by generateStaticParams). */
export function langPagesAll(lang: string): LangParameterPage[] {
  return PAGES[lang] ?? [];
}

/** Published pages for a language (staging hidden in production). */
export function publishedLangPages(lang: string): LangParameterPage[] {
  return filterPublished(langPagesAll(lang));
}

export function getLangPage(lang: string, slug: string): LangParameterPage | null {
  return langPagesAll(lang).find((p) => p.slug === slug) ?? null;
}

/** Every published page across all native staging languages (for the sitemap). */
export function allPublishedLangPages(): { lang: string; page: LangParameterPage }[] {
  return Object.keys(PAGES).flatMap((lang) =>
    publishedLangPages(lang).map((page) => ({ lang, page })),
  );
}

export function langConfig(lang: string) {
  return LANG_CONFIG[lang] ?? null;
}
