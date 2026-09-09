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

export interface IndexItem {
  slug: string;
  /** The native-script H1 of that parameter's page. */
  h1: string;
  /** English test name (e.g. HbA1c, TSH) — kept in English, searchable. */
  testName: string;
}

export interface IndexMeta {
  /** Native H1 for the index page. */
  heading: string;
  /** Native placeholder for the search box. */
  searchPlaceholder: string;
  /** Native "no results" message. */
  noResults: string;
  dir: "ltr" | "rtl";
}

export const LANG_INDEX_META: Record<string, IndexMeta> = {
  hi: { heading: "हिंदी में रक्त परीक्षण परिणाम", searchPlaceholder: "खोजें...", noResults: "कोई परिणाम नहीं मिला", dir: "ltr" },
  te: { heading: "తెలుగులో రక్త పరీక్ష ఫలితాలు", searchPlaceholder: "వెతకండి...", noResults: "ఫలితాలు ఏవీ కనబడలేదు", dir: "ltr" },
  kn: { heading: "ಕನ್ನಡದಲ್ಲಿ ರಕ್ತ ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶಗಳು", searchPlaceholder: "ಹುಡುಕಿ...", noResults: "ಯಾವುದೇ ಫಲಿತಾಂಶಗಳಿಲ್ಲ", dir: "ltr" },
  ml: { heading: "മലയാളത്തിൽ രക്തപരിശോധന ഫലങ്ങൾ", searchPlaceholder: "തിരയുക...", noResults: "ഫലങ്ങളൊന്നും കണ്ടെത്തിയില്ല", dir: "ltr" },
  ta: { heading: "தமிழில் இரத்த பரிசோதனை முடிவுகள்", searchPlaceholder: "தேடுங்கள்...", noResults: "முடிவுகள் எதுவும் இல்லை", dir: "ltr" },
  es: { heading: "Resultados de análisis de sangre en español", searchPlaceholder: "Buscar...", noResults: "Sin resultados", dir: "ltr" },
  pt: { heading: "Resultados de exames de sangue em português", searchPlaceholder: "Pesquisar...", noResults: "Nenhum resultado encontrado", dir: "ltr" },
  bn: { heading: "বাংলায় রক্ত পরীক্ষার ফলাফল", searchPlaceholder: "খুঁজুন...", noResults: "কোনো ফলাফল পাওয়া যায়নি", dir: "ltr" },
  ar: { heading: "نتائج تحاليل الدم بالعربية", searchPlaceholder: "ابحث...", noResults: "لا توجد نتائج", dir: "rtl" },
};

/** Every published parameter for a language, normalised for the index list. */
export function langIndexItems(lang: string): IndexItem[] {
  if (lang === "hi") {
    return HINDI_PARAMETERS.map((p) => ({ slug: p.slug, h1: p.h1, testName: p.testName }));
  }
  return publishedLangPages(lang).map((p) => ({ slug: p.slug, h1: p.h1, testName: p.testName }));
}
