/**
 * content/i18n/index-meta.ts — per-language strings + item list for the
 * /[lang]/parameters index pages (LANG_INDEX session).
 *
 * Native headings, search placeholders and "no results" text are written natively
 * (one per language, no health claims). Hindi lives in content/hi (separate from
 * the te/kn/ml/ta/es/pt/bn/ar staging langs in content/i18n), so its item list
 * comes from HINDI_PARAMETERS; the rest from publishedLangPages.
 */
import { publishedLangPages } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import {
  publishedParameterPages,
  getParameterPageByCanonical,
} from "@/content/parameters/data";
import type { PanelKey } from "@/content/parameters/types";

export interface IndexItem {
  slug: string;
  /** The native-script H1 of that parameter's page. */
  h1: string;
  /** English test name (e.g. HbA1c, TSH) — kept in English, searchable. */
  testName: string;
  /**
   * NIGHT6 Task 2 — the English panel(s) this parameter belongs to, so the
   * language index renders the same panel accordion as /parameters.
   */
  panels: PanelKey[];
}

export interface IndexMeta {
  /** Native H1 for the index page. */
  heading: string;
  /** Native placeholder for the search box. */
  searchPlaceholder: string;
  /** Native "no results" message. */
  noResults: string;
  dir: "ltr" | "rtl";
  /** UX FIX 1 — native "Available in 9 languages" banner text. */
  bannerText: string;
  /** UX FIX 1 — native "Browse all languages" link label. */
  bannerLink: string;
}

export const LANG_INDEX_META: Record<string, IndexMeta> = {
  hi: { heading: "हिंदी में रक्त परीक्षण परिणाम", searchPlaceholder: "खोजें...", noResults: "कोई परिणाम नहीं मिला", dir: "ltr", bannerText: "9 भाषाओं में उपलब्ध", bannerLink: "सभी भाषाएँ देखें" },
  te: { heading: "తెలుగులో రక్త పరీక్ష ఫలితాలు", searchPlaceholder: "వెతకండి...", noResults: "ఫలితాలు ఏవీ కనబడలేదు", dir: "ltr", bannerText: "9 భాషల్లో అందుబాటులో", bannerLink: "అన్ని భాషలను చూడండి" },
  kn: { heading: "ಕನ್ನಡದಲ್ಲಿ ರಕ್ತ ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶಗಳು", searchPlaceholder: "ಹುಡುಕಿ...", noResults: "ಯಾವುದೇ ಫಲಿತಾಂಶಗಳಿಲ್ಲ", dir: "ltr", bannerText: "9 ಭಾಷೆಗಳಲ್ಲಿ ಲಭ್ಯ", bannerLink: "ಎಲ್ಲಾ ಭಾಷೆಗಳನ್ನು ನೋಡಿ" },
  ml: { heading: "മലയാളത്തിൽ രക്തപരിശോധന ഫലങ്ങൾ", searchPlaceholder: "തിരയുക...", noResults: "ഫലങ്ങളൊന്നും കണ്ടെത്തിയില്ല", dir: "ltr", bannerText: "9 ഭാഷകളിൽ ലഭ്യം", bannerLink: "എല്ലാ ഭാഷകളും കാണുക" },
  ta: { heading: "தமிழில் இரத்த பரிசோதனை முடிவுகள்", searchPlaceholder: "தேடுங்கள்...", noResults: "முடிவுகள் எதுவும் இல்லை", dir: "ltr", bannerText: "9 மொழிகளில் கிடைக்கிறது", bannerLink: "எல்லா மொழிகளையும் காண்க" },
  es: { heading: "Resultados de análisis de sangre en español", searchPlaceholder: "Buscar...", noResults: "Sin resultados", dir: "ltr", bannerText: "Disponible en 9 idiomas", bannerLink: "Ver todos los idiomas" },
  pt: { heading: "Resultados de exames de sangue em português", searchPlaceholder: "Pesquisar...", noResults: "Nenhum resultado encontrado", dir: "ltr", bannerText: "Disponível em 9 idiomas", bannerLink: "Ver todos os idiomas" },
  bn: { heading: "বাংলায় রক্ত পরীক্ষার ফলাফল", searchPlaceholder: "খুঁজুন...", noResults: "কোনো ফলাফল পাওয়া যায়নি", dir: "ltr", bannerText: "9টি ভাষায় উপলব্ধ", bannerLink: "সব ভাষা দেখুন" },
  ar: { heading: "نتائج تحاليل الدم بالعربية", searchPlaceholder: "ابحث...", noResults: "لا توجد نتائج", dir: "rtl", bannerText: "متوفر بـ 9 لغات", bannerLink: "تصفّح كل اللغات" },
};

// A few language pages use a legacy slug that is not an English slug and whose
// test name is not an English canonical ("SGPT (ALT)", "Thyroid Profile").
const PANEL_FALLBACK: Record<string, PanelKey[]> = {
  "sgpt-alt": ["liver"],
  "thyroid-profile": ["thyroid"],
};

/**
 * NIGHT6 Task 2 — resolve a language page to its English panel(s): shared slug
 * first, then the English test name, then the legacy-slug fallback.
 */
export function langItemPanels(slug: string, testName: string): PanelKey[] {
  const en =
    publishedParameterPages().find((p) => p.slug === slug) ??
    getParameterPageByCanonical(testName);
  return en?.panels ?? PANEL_FALLBACK[slug] ?? [];
}

/** Every published parameter for a language, normalised for the index list. */
export function langIndexItems(lang: string): IndexItem[] {
  const rows =
    lang === "hi"
      ? HINDI_PARAMETERS.map((p) => ({ slug: p.slug, h1: p.h1, testName: p.testName }))
      : publishedLangPages(lang).map((p) => ({ slug: p.slug, h1: p.h1, testName: p.testName }));
  return rows.map((r) => ({ ...r, panels: langItemPanels(r.slug, r.testName) }));
}
