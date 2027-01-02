/**
 * Related tests in the SAME language, so a reader who landed on
 * "/ta/parameters/mchc" can keep exploring in Tamil (MCH, MCV, Hemoglobin…)
 * instead of leaving. Uses the English "read together" network and keeps only
 * tests that have a published page in that language.
 */
import { getParameterPage, PARAMETER_PAGES } from "@/content/parameters/data";
import { readTogetherForParam } from "@/lib/parameters/related-network";
import { langPagesAll } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { isPublished } from "@/lib/publish";

export interface LangLink { label: string; href: string }

export const RELATED_HEADING: Record<string, string> = {
  hi: "ये टेस्ट भी देखें",
  te: "ఈ టెస్ట్‌లు కూడా చూడండి",
  ta: "இந்த டெஸ்ட்களையும் பாருங்கள்",
  kn: "ಈ ಟೆಸ್ಟ್‌ಗಳನ್ನೂ ನೋಡಿ",
  ml: "ഈ ടെസ്റ്റുകളും നോക്കൂ",
  bn: "এই টেস্টগুলিও দেখুন",
  es: "También te puede interesar",
  pt: "Veja também",
  ar: "اقرأ أيضًا",
};

export function relatedLangLinks(lang: string, enSlug: string, max = 4): LangLink[] {
  const en = getParameterPage(enSlug);
  if (!en) return [];
  const pages: { slug: string; enSlug: string; testName: string; publishEnv?: string }[] =
    lang === "hi" ? (HINDI_PARAMETERS as never) : (langPagesAll(lang) as never);
  const byEn = new Map(pages.filter(isPublished).map((p) => [p.enSlug, p]));
  const out: LangLink[] = [];
  for (const l of readTogetherForParam(en.canonical, enSlug, 12)) {
    const slug = l.href.replace("/parameters/", "");
    const p = byEn.get(slug);
    if (p && p.enSlug !== enSlug) out.push({ label: p.testName, href: `/${lang}/parameters/${p.slug}` });
    if (out.length >= max) break;
  }
  // Fill from the same panel (e.g. the other CBC tests), in page order.
  if (out.length < max) {
    const have = new Set(out.map((o) => o.href));
    for (const sib of PARAMETER_PAGES) {
      if (out.length >= max) break;
      if (sib.slug === enSlug || sib.panel !== en.panel) continue;
      const p = byEn.get(sib.slug);
      const href = p ? `/${lang}/parameters/${p.slug}` : "";
      if (p && !have.has(href)) { out.push({ label: p.testName, href }); have.add(href); }
    }
  }
  return out;
}
