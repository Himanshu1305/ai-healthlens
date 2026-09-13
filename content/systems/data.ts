/**
 * content/systems/data.ts — NIGHT1B Task 10. Aggregations over the taxonomy for
 * the /systems hub pages. Kept separate from taxonomy.ts (which data.ts imports)
 * to avoid a circular import: this file imports PARAMETER_PAGES.
 */
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { publishedPatternPages, patternH1 } from "@/content/patterns/data";
import { publishedConditionPages } from "@/content/conditions/data";
import {
  BODY_SYSTEMS,
  SYSTEM_SLUGS,
  PATTERN_SYSTEMS,
  CONDITION_SYSTEMS,
  type SystemSlug,
  type BodySystem,
} from "@/content/systems/taxonomy";

export interface SystemParameterRef {
  canonical: string;
  slug: string;
  /** false = cross-listed here as a secondary system (its home is elsewhere). */
  primary: boolean;
}

/** Parameters in a system: primaries first, then cross-listed secondaries. */
export function parametersForSystem(slug: SystemSlug): SystemParameterRef[] {
  const primaries = PARAMETER_PAGES.filter((p) => p.primarySystem === slug)
    .map((p) => ({ canonical: p.canonical, slug: p.slug, primary: true }));
  const secondaries = PARAMETER_PAGES.filter((p) => p.secondarySystems.includes(slug))
    .map((p) => ({ canonical: p.canonical, slug: p.slug, primary: false }));
  return [
    ...primaries.sort((a, b) => a.canonical.localeCompare(b.canonical)),
    ...secondaries.sort((a, b) => a.canonical.localeCompare(b.canonical)),
  ];
}

export interface SystemSummary extends BodySystem {
  primaryCount: number;
  secondaryCount: number;
}

export function systemSummary(slug: SystemSlug): SystemSummary {
  const params = parametersForSystem(slug);
  return {
    ...BODY_SYSTEMS[slug],
    primaryCount: params.filter((p) => p.primary).length,
    secondaryCount: params.filter((p) => !p.primary).length,
  };
}

/** All 13 systems with counts, for the index. */
export const SYSTEM_INDEX: SystemSummary[] = SYSTEM_SLUGS.map(systemSummary);

/** Pattern pages whose primary or secondary system includes this system. */
export function patternsForSystem(slug: SystemSlug): { slug: string; title: string }[] {
  return publishedPatternPages()
    .filter((p) => {
      const t = PATTERN_SYSTEMS[p.slug];
      return t && (t.primarySystem === slug || t.secondarySystems.includes(slug));
    })
    .map((p) => ({ slug: p.slug, title: patternH1(p) }));
}

/** Condition pages whose primary or secondary system includes this system. */
export function conditionsForSystem(slug: SystemSlug): { slug: string; title: string }[] {
  return publishedConditionPages()
    .filter((c) => {
      const t = CONDITION_SYSTEMS[c.slug];
      return t && (t.primarySystem === slug || t.secondarySystems.includes(slug));
    })
    .map((c) => ({ slug: c.slug, title: c.label ?? c.slug }));
}
