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
// New pages, in parts. "/index" matters: "@/content/i18n/te" is the older file.
import { NEW_PAGES as TE_NEW } from "@/content/i18n/te/index";
import { NEW_PAGES as KN_NEW } from "@/content/i18n/kn/index";
import { NEW_PAGES as ML_NEW } from "@/content/i18n/ml/index";
import { NEW_PAGES as TA_NEW } from "@/content/i18n/ta/index";
import { NEW_PAGES as ES_NEW } from "@/content/i18n/es/index";
import { NEW_PAGES as PT_NEW } from "@/content/i18n/pt/index";
import { NEW_PAGES as BN_NEW } from "@/content/i18n/bn/index";
import { NEW_PAGES as AR_NEW } from "@/content/i18n/ar/index";

export type { LangParameterPage, LangLabels } from "@/content/i18n/types";
export { LANG_CONFIG, LANG_CODES } from "@/content/i18n/config";

const PAGES: Record<string, LangParameterPage[]> = {
  te: [...TE_PAGES, ...TE_NEW],
  kn: [...KN_PAGES, ...KN_NEW],
  ml: [...ML_PAGES, ...ML_NEW],
  ta: [...TA_PAGES, ...TA_NEW],
  es: [...ES_PAGES, ...ES_NEW],
  pt: [...PT_PAGES, ...PT_NEW],
  bn: [...BN_PAGES, ...BN_NEW],
  ar: [...AR_PAGES, ...AR_NEW],
};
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
