/**
 * lib/i18n/home-guides.ts — server only. For a homepage language, the map from
 * English test slug to that language's guide page, for the guides that exist.
 */
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { publishedLangPages } from "@/content/i18n/data";
import type { HomeLang } from "@/lib/i18n/home-lang";

export function homeGuides(lang: HomeLang | "en"): Record<string, string> {
  if (lang === "en") return {};
  const pages: { slug: string; enSlug?: string }[] = lang === "hi" ? HINDI_PARAMETERS : publishedLangPages(lang);
  return Object.fromEntries(pages.map((p) => [p.enSlug ?? p.slug, `/${lang}/parameters/${p.slug}`]));
}
