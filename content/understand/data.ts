/**
 * content/understand/data.ts — registry + helpers for the /understand cluster.
 * A landing page's cited facts (range, high/low meaning, factors) are DERIVED at
 * build time from the parameter page it points at, so numbers are never authored
 * (or hallucinated) here. Drives the route, the index, the sitemap and verify-seo.
 */
import { getParameterPage } from "@/content/parameters/data";
import { getFoodHub } from "@/content/foods/data";
import { filterPublished } from "@/lib/publish";
import { UNDERSTAND_LANDINGS } from "@/content/understand/landings";
import { UNDERSTAND_CONDITIONS } from "@/content/understand/conditions";
import { UNDERSTAND_COMPARISONS } from "@/content/understand/comparisons";
import type {
  UnderstandPage,
  UnderstandLanding,
  UnderstandCondition,
  UnderstandComparison,
  UnderstandFaq,
} from "@/content/understand/types";

export type {
  UnderstandPage,
  UnderstandLanding,
  UnderstandCondition,
  UnderstandComparison,
  UnderstandFaq,
} from "@/content/understand/types";

export const UNDERSTAND_PAGES: UnderstandPage[] = [
  ...UNDERSTAND_LANDINGS,
  ...UNDERSTAND_CONDITIONS,
  ...UNDERSTAND_COMPARISONS,
];

export function publishedUnderstandPages(): UnderstandPage[] {
  return filterPublished(UNDERSTAND_PAGES);
}

export function getUnderstandPage(slug: string): UnderstandPage | null {
  return UNDERSTAND_PAGES.find((p) => p.slug === slug) ?? null;
}

/** The cited facts derived from the parameter page a landing points at. */
export interface DerivedFacts {
  canonical: string;
  paramSlug: string;
  rangeIndia: string;
  rangeGlobal: string;
  rangeNote: string;
  /** The cited range-context note (e.g. HbA1c's ADA + RSSDI target note), if any. */
  rangeContext?: string;
  citation: string;
  highMeans: string;
  lowMeans: string;
  factors: string[];
  /** A couple of the parameter's own (already-cited) FAQs, to reach ≥4 total. */
  paramFaqs: UnderstandFaq[];
}

export function derivedFactsFor(landing: UnderstandLanding): DerivedFacts | null {
  const p = getParameterPage(landing.paramSlug);
  if (!p) return null;
  return {
    canonical: p.canonical,
    paramSlug: p.slug,
    rangeIndia: p.normalRange.india,
    rangeGlobal: p.normalRange.global,
    rangeNote: p.normalRange.note,
    rangeContext: p.rangeContext?.note,
    citation: p.citation,
    highMeans: p.highMeans,
    lowMeans: p.lowMeans,
    factors: p.factorsAffecting,
    paramFaqs: p.faqs.slice(0, 2).map((f) => ({ q: f.q, a: f.a })),
  };
}

/** The full FAQ list for a landing page: Gemini extras + one derived (≥4 total). */
export function landingFaqs(landing: UnderstandLanding): UnderstandFaq[] {
  const facts = derivedFactsFor(landing);
  const derived = facts ? facts.paramFaqs : [];
  const all = [...landing.extraFaqs, ...derived];
  // De-dupe by question, keep ≥4.
  const seen = new Set<string>();
  const out: UnderstandFaq[] = [];
  for (const f of all) {
    const key = f.q.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

/** Question-form section headings rendered on a landing page (for AEO). */
export function landingSectionHeadings(landing: UnderstandLanding): string[] {
  const p = getParameterPage(landing.paramSlug);
  const name = p?.canonical ?? landing.slug;
  return [
    `What does a high ${name} result mean?`,
    `What does a low ${name} result mean?`,
    `What affects your ${name} result?`,
  ];
}

/** Condition page: the landing members that resolve to a real published page. */
export function conditionMembers(cond: UnderstandCondition): UnderstandLanding[] {
  return cond.memberLandingSlugs
    .map((s) => UNDERSTAND_LANDINGS.find((l) => l.slug === s))
    .filter((l): l is UnderstandLanding => !!l);
}

/** The /understand landing slug for a parameter slug, if a published one exists. */
export function understandSlugForParam(paramSlug: string): string | null {
  const l = publishedUnderstandPages().find(
    (p): p is UnderstandLanding => p.kind === "landing" && p.paramSlug === paramSlug,
  );
  return l ? l.slug : null;
}

/** Resolve a food hub link (label + href) for a hub slug, or null. */
export function hubLink(hubSlug: string): { label: string; href: string } | null {
  const hub = getFoodHub(hubSlug);
  if (!hub) return null;
  return { label: `${hub.nutrient}-rich foods`, href: `/foods/${hub.slug}` };
}
