/**
 * content/i18n/hub.ts — the shared language-discovery layer (Language Hub session).
 *
 * ONE source of truth for "which languages does English parameter <slug> exist in".
 * The per-parameter hub page, the globe button on the English page, the /languages
 * index and the tests all import from here, so the count can never drift between
 * surfaces (cross-surface consistency, HUB Task 4.4).
 *
 * Native names only — NO flag emoji anywhere (a hard rule this session). Hindi is
 * stored separately (content/hi) from the te/kn/ml/ta staging langs (content/i18n),
 * so both sources are matched here on slug OR enSlug (the English param slug and a
 * native page's slug can differ — e.g. English "vitamin-d-25-oh" ↔ te "vitamin-d").
 */
import { LANG_CODES } from "@/content/i18n/config";
import { publishedLangPages } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { publishedParameterPages, getParameterPage } from "@/content/parameters/data";

/** Native + English display names for every supported language. NO flags. */
export const LANG_NAMES: Record<string, { native: string; english: string }> = {
  en: { native: "English", english: "English" },
  hi: { native: "हिंदी", english: "Hindi" },
  te: { native: "తెలుగు", english: "Telugu" },
  kn: { native: "ಕನ್ನಡ", english: "Kannada" },
  ml: { native: "മലയാളം", english: "Malayalam" },
  ta: { native: "தமிழ்", english: "Tamil" },
  es: { native: "Español", english: "Spanish" },
  pt: { native: "Português", english: "Portuguese" },
  bn: { native: "বাংলা", english: "Bengali" },
  ar: { native: "العربية", english: "Arabic" },
};

/**
 * Languages that are announced but not yet built — static placeholders only.
 * LANG_EXPAND: Spanish, Portuguese, Bengali and Arabic are now LIVE (each with 15
 * parameters), so there are no coming-soon languages. Kept as an (empty) export so
 * the hub's coming-soon section reappears automatically if a future language is
 * announced before it is built.
 */
export const COMING_SOON: Array<{ code: string; native: string; english: string }> = [];

export interface LiveLanguage {
  /** BCP-47 code (en | hi | te | kn | ml | ta). */
  code: string;
  /** Native-script display name (e.g. తెలుగు). */
  native: string;
  /** English label (e.g. Telugu). */
  english: string;
  /** The route to this language's version of the parameter. */
  href: string;
}

/**
 * Every LIVE language version of an English parameter slug, English FIRST.
 * English is always live. Hindi is live when a HINDI_PARAMETERS entry matches;
 * te/kn/ml/ta are live when a PUBLISHED native page matches (slug OR enSlug).
 */
export function liveLanguagesFor(slug: string): LiveLanguage[] {
  const out: LiveLanguage[] = [
    { code: "en", native: LANG_NAMES.en.native, english: LANG_NAMES.en.english, href: `/parameters/${slug}` },
  ];

  const hp = HINDI_PARAMETERS.find((p) => p.slug === slug || p.enSlug === slug);
  if (hp) {
    out.push({ code: "hi", native: LANG_NAMES.hi.native, english: LANG_NAMES.hi.english, href: `/hi/parameters/${hp.slug}` });
  }

  for (const code of LANG_CODES) {
    const lp = publishedLangPages(code).find((p) => p.slug === slug || p.enSlug === slug);
    if (lp) {
      out.push({ code, native: LANG_NAMES[code].native, english: LANG_NAMES[code].english, href: `/${code}/parameters/${lp.slug}` });
    }
  }
  return out;
}

/** Count of live language versions INCLUDING English (1 = English only). */
export function languageCountFor(slug: string): number {
  return liveLanguagesFor(slug).length;
}

/**
 * English parameter slugs that have at least one NON-English language version —
 * used for the hub's "other parameters in multiple languages" chip row.
 */
export function parametersWithLanguages(): string[] {
  return publishedParameterPages()
    .map((p) => p.slug)
    .filter((slug) => languageCountFor(slug) > 1);
}

/**
 * How many parameters each language covers — the count shown on the /languages
 * index. Single source of truth so the index and the cross-surface check agree.
 * NOTE: Hindi lives in content/hi (a separate module from the te/kn/ml/ta staging
 * langs), so its canonical count comes from HINDI_PARAMETERS, not publishedLangPages.
 */
export function parameterCountFor(code: string): number {
  if (code === "en") return publishedParameterPages().length;
  if (code === "hi") return HINDI_PARAMETERS.length;
  if (LANG_CODES.includes(code)) return publishedLangPages(code).length;
  return 0; // es/pt — coming soon
}

/** The three most-searched parameters, as ENGLISH slugs (native slugs may differ). */
export const POPULAR_EN_SLUGS = ["hemoglobin", "vitamin-d-25-oh", "hba1c"] as const;

export interface ParamLink {
  label: string;
  href: string;
}

/**
 * Links to a language's top-3 popular parameter pages (haemoglobin, vitamin-d,
 * hba1c). Resolves the correct per-language slug (English "vitamin-d-25-oh" ↔
 * native "vitamin-d"); skips any the language does not have.
 */
export function topParameterLinksFor(code: string): ParamLink[] {
  const out: ParamLink[] = [];
  for (const enSlug of POPULAR_EN_SLUGS) {
    const en = getParameterPage(enSlug);
    const label = en?.canonical ?? enSlug;
    if (code === "en") {
      if (en) out.push({ label, href: `/parameters/${enSlug}` });
      continue;
    }
    if (code === "hi") {
      const hp = HINDI_PARAMETERS.find((p) => p.slug === enSlug || p.enSlug === enSlug);
      if (hp) out.push({ label, href: `/hi/parameters/${hp.slug}` });
      continue;
    }
    if (LANG_CODES.includes(code)) {
      const lp = publishedLangPages(code).find((p) => p.slug === enSlug || p.enSlug === enSlug);
      if (lp) out.push({ label, href: `/${code}/parameters/${lp.slug}` });
    }
  }
  return out;
}
