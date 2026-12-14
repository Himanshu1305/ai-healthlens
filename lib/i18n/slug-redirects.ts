import { langPagesAll } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { PARAMETER_PAGES } from "@/content/parameters/data";

/**
 * Where to send a parameter URL that has no page (Dec 2026: Search Console
 * listed 63 "Not found" URLs). Pages call these just before notFound() and
 * issue a permanent redirect instead, so no long redirect table is needed.
 *
 * - /<lang>/parameters/<english-slug>: translations keep their own slugs
 *   (ta "sgot-ast" for "ast-sgot"), but hreflang tags and the header language
 *   switcher used the English slug. → the translated page, or the English page
 *   when that language has no translation.
 * - /parameters/<slug><Name> ("neutrophilsNeutrophils"): an old crawl glued the
 *   link text onto the slug. → /parameters/<slug>.
 */

function pagesFor(lang: string): { slug: string; enSlug?: string }[] {
  return lang === "hi" ? HINDI_PARAMETERS : langPagesAll(lang);
}

/** Destination for a missing /<lang>/parameters/<slug>, or null for a real 404. */
export function langParamRedirect(lang: string, slug: string): string | null {
  const translated = pagesFor(lang).find((p) => p.enSlug === slug && p.slug !== slug);
  if (translated) return `/${lang}/parameters/${translated.slug}`;
  if (PARAMETER_PAGES.some((p) => p.slug === slug)) return `/parameters/${slug}`;
  return null;
}

/** Destination for a missing English /parameters/<slug>, or null for a real 404. */
export function gluedParamRedirect(slug: string): string | null {
  // Longest real slug that the bad slug starts with, followed by a capital letter.
  let best: string | null = null;
  for (const p of PARAMETER_PAGES) {
    if (slug.length > p.slug.length && slug.startsWith(p.slug) && /[A-Z]/.test(slug[p.slug.length]))
      if (!best || p.slug.length > best.length) best = p.slug;
  }
  return best ? `/parameters/${best}` : null;
}
