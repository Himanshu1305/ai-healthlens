/**
 * lib/results/system-groups.ts — NIGHT1B Task 11. Group a report's parameters by
 * body system into three buckets (out of range / within range / not tested), with
 * per-system fractions and a header triplet. PURE + deterministic.
 *
 * Rules that matter (all asserted in tests):
 *  - counts EXCLUDE no-reference-range parameters (Task 2): an "unparsed" value is
 *    tested but is neither out-of-range nor within-range.
 *  - a parameter appears ONCE, under its PRIMARY system — never duplicated into a
 *    secondary system.
 *  - "not tested" is a completeness disclosure only — names, never an order link.
 */
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";
import { BODY_SYSTEMS, SYSTEM_SLUGS, type SystemSlug } from "@/content/systems/taxonomy";
import type { DisplayParam } from "@/lib/results/build";

function isOutOfRange(flag: string): boolean {
  return (
    flag === "low" || flag === "high" ||
    flag.startsWith("borderline") || flag.startsWith("critical")
  );
}

export interface SystemGroup {
  slug: SystemSlug;
  name: string;
  outOfRange: DisplayParam[];
  withinRange: DisplayParam[];
  /** Tested but not comparable (no printed range) — shown, not counted (Task 2). */
  uncomparable: DisplayParam[];
  /** Canonical names in this system that this report did not test. */
  notTested: string[];
  testedCount: number;
  outOfRangeCount: number;
}

export interface SystemGroupedResults {
  systems: SystemGroup[];
  totalTested: number;
  totalOutOfRange: number;
  totalWithinRange: number;
}

/** All parameter canonicals whose PRIMARY system is `slug` (the system's full set). */
function canonicalsForSystem(slug: SystemSlug): string[] {
  return PARAMETER_PAGES.filter((p) => p.primarySystem === slug).map((p) => p.canonical);
}

export function groupResultsBySystem(params: DisplayParam[]): SystemGroupedResults {
  const testedCanonicals = new Set(params.map((p) => p.canonical));
  const groups: SystemGroup[] = [];
  let totalTested = 0;
  let totalOutOfRange = 0;
  let totalWithinRange = 0;

  for (const slug of SYSTEM_SLUGS) {
    // A parameter lands in a system ONLY via its primary system (no duplication).
    const inSystem = params.filter(
      (p) => getParameterPageByCanonical(p.canonical)?.primarySystem === slug,
    );
    if (inSystem.length === 0) {
      // Still surface systems with a not-tested set? Only show systems the report
      // actually touched — keep the view about THIS report.
      continue;
    }
    const outOfRange = inSystem.filter((p) => isOutOfRange(p.flag));
    const withinRange = inSystem.filter((p) => p.flag === "normal");
    const uncomparable = inSystem.filter((p) => !isOutOfRange(p.flag) && p.flag !== "normal");
    const notTested = canonicalsForSystem(slug).filter((c) => !testedCanonicals.has(c));

    totalTested += inSystem.length;
    totalOutOfRange += outOfRange.length;
    totalWithinRange += withinRange.length;

    groups.push({
      slug,
      name: BODY_SYSTEMS[slug].name,
      outOfRange,
      withinRange,
      uncomparable,
      notTested,
      testedCount: inSystem.length,
      outOfRangeCount: outOfRange.length,
    });
  }

  // Out-of-range systems first (most to discuss), then by tested count.
  groups.sort((a, b) => b.outOfRangeCount - a.outOfRangeCount || b.testedCount - a.testedCount);

  return { systems: groups, totalTested, totalOutOfRange, totalWithinRange };
}
