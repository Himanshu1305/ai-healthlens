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

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * The real slug inside a glued one, or null. An old crawl glued the link text
 * onto the slug: "rbcRBC", "hs-crphs-CRP", "egfreGFR", "ca-125CA-125". Match
 * the longest real slug the bad one starts with, where the rest is that test's
 * name (same letters, any case/punctuation) or starts with a capital letter.
 * Real slugs are all lowercase, so a real page can never match.
 */
export function gluedSlugTarget(slug: string, known: Iterable<string>): string | null {
  let best: string | null = null;
  for (const k of known) {
    if (slug.length <= k.length || !slug.startsWith(k)) continue;
    const rest = slug.slice(k.length);
    if (!/[A-Z]/.test(rest)) continue;
    if (norm(rest) === norm(k) || /^[A-Z]/.test(rest)) {
      if (!best || k.length > best.length) best = k;
    }
  }
  return best;
}

/** Destination for a missing English /parameters/<slug>, or null for a real 404. */
export function gluedParamRedirect(slug: string): string | null {
  const to = gluedSlugTarget(slug, PARAMETER_PAGES.map((p) => p.slug));
  return to ? `/parameters/${to}` : null;
}
