/**
 * lib/parameters/related-network.ts — Session 2 Task 8. The internal-linking
 * graph for a parameter page: the parameters it is read together with (from the
 * cited combination rules and pattern pages), the pattern pages it appears on,
 * and the condition pages where it is commonly ordered. This turns the site from
 * a collection of articles into a navigable knowledge graph.
 */
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { publishedPatternPages, patternH1 } from "@/content/patterns/data";
import { publishedConditionPages, conditionH1 } from "@/content/conditions/data";
import { COMBINATION_RULES } from "@/lib/questions/combinations";

export interface NetworkLink {
  label: string;
  href: string;
}

/** Pattern pages whose parameters include this slug. */
export function patternsForParamSlug(slug: string): NetworkLink[] {
  return publishedPatternPages()
    .filter((p) => p.params.some((x) => x.paramSlug === slug))
    .map((p) => ({ label: patternH1(p), href: `/patterns/${p.slug}` }));
}

/** Condition pages where this slug is one of the tests commonly ordered. */
export function conditionsForParamSlug(slug: string): NetworkLink[] {
  return publishedConditionPages()
    .filter((c) => c.tests.some((t) => t.paramSlug === slug))
    .map((c) => ({ label: conditionH1(c), href: `/conditions/${c.slug}` }));
}

/**
 * The parameters this one is read together with — the co-parameters of every
 * combination rule and pattern page that includes it, resolved to live parameter
 * links, deduped and capped (3–5).
 */
export function readTogetherForParam(canonical: string, slug: string, max = 5): NetworkLink[] {
  const coNames = new Set<string>();
  // Combination rules that include this parameter (by canonical).
  for (const rule of COMBINATION_RULES) {
    if (!rule.params.some((rp) => rp.canonical === canonical)) continue;
    for (const rp of rule.params) if (rp.canonical !== canonical) coNames.add(rp.canonical);
  }
  const out: NetworkLink[] = [];
  const seen = new Set<string>();
  const push = (coCanonical: string) => {
    const page = getParameterPageByCanonical(coCanonical);
    if (!page || page.slug === slug || seen.has(page.slug)) return;
    seen.add(page.slug);
    out.push({ label: page.canonical, href: `/parameters/${page.slug}` });
  };
  for (const name of coNames) push(name);
  // Pattern co-parameters (resolved by slug → canonical label).
  for (const p of publishedPatternPages()) {
    if (!p.params.some((x) => x.paramSlug === slug)) continue;
    for (const x of p.params) {
      if (x.paramSlug === slug || seen.has(x.paramSlug)) continue;
      seen.add(x.paramSlug);
      out.push({ label: x.label, href: `/parameters/${x.paramSlug}` });
    }
  }
  return out.slice(0, max);
}

export interface ParameterNetwork {
  readTogether: NetworkLink[];
  patterns: NetworkLink[];
  conditions: NetworkLink[];
}

/** The full related-network for a parameter page. */
export function relatedNetworkFor(canonical: string, slug: string): ParameterNetwork {
  return {
    readTogether: readTogetherForParam(canonical, slug),
    patterns: patternsForParamSlug(slug),
    conditions: conditionsForParamSlug(slug),
  };
}

/** True when there is any internal link to render. */
export function hasNetwork(n: ParameterNetwork): boolean {
  return n.readTogether.length > 0 || n.patterns.length > 0 || n.conditions.length > 0;
}
