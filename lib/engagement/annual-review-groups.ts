/**
 * lib/engagement/annual-review-groups.ts — group the year's CHANGES by what the
 * parameters relate to, and attach the cited "read together" relation (FIXES4
 * Phase 9, finding O). This applies the FIXES3 pattern layer to change over time.
 *
 * THE LIMIT (9.3, T2). We say WHICH values moved and WHAT those markers are read
 * for — cited — and NOTHING about the reader (no wellbeing verdict of any kind).
 * "N of these moved toward their range" is a factual statement about the numbers;
 * the `readTogether` clause is condition-free by construction (it describes what a
 * doctor DOES, never a diagnosis). Pure + unit-tested; no model, no invented
 * significance — every relation comes from a cited COMBINATION_RULE.
 */
import { COMBINATION_RULES } from "@/lib/questions/combinations";

export interface AnnualChange {
  canonical: string;
  from: number;
  to: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
}

export interface AnnualRelation {
  /** e.g. "the lipid markers". */
  label: string;
  /** why a doctor reads them together — condition-free (T2). */
  readTogether: string;
  /** the citing body, e.g. "NCEP ATP III". */
  citation: string;
}

export interface AnnualGroup {
  key: string;
  /** Present only where a cited combination rule relates ≥2 changed members. */
  relation?: AnnualRelation;
  changes: AnnualChange[];
  /** How many members moved TOWARD their range (factual, no verdict). */
  towardCount: number;
  /** How many members moved AWAY from their range (factual, no verdict). */
  awayCount: number;
}

/**
 * Did the value move toward (or into) its range? null when there is no range to
 * judge against. Distance is measured from the nearest range bound.
 */
export function movedTowardRange(c: AnnualChange): boolean | null {
  if (c.refLow == null || c.refHigh == null) return null;
  const lo = c.refLow;
  const hi = c.refHigh;
  const dist = (v: number) => (v < lo ? lo - v : v > hi ? v - hi : 0);
  return dist(c.to) < dist(c.from);
}

/**
 * Group the changes: a group per cited combination rule that relates ≥2 changed
 * members (each change claimed by at most one rule, in rule order), then a single
 * "other" group for the rest. Relations come only from COMBINATION_RULES — never
 * invented.
 */
export function groupAnnualChanges(changes: readonly AnnualChange[]): AnnualGroup[] {
  const byName = new Map(changes.map((c) => [c.canonical, c]));
  const claimed = new Set<string>();
  const groups: AnnualGroup[] = [];

  for (const rule of COMBINATION_RULES) {
    const members = rule.params
      .map((p) => byName.get(p.canonical))
      .filter((c): c is AnnualChange => !!c && !claimed.has(c.canonical));
    if (members.length < 2) continue; // a relation needs at least two changed members
    members.forEach((m) => claimed.add(m.canonical));
    groups.push({
      key: rule.id,
      relation: { label: rule.groupLabel, readTogether: rule.readTogether, citation: rule.source.body },
      changes: members,
      towardCount: members.filter((m) => movedTowardRange(m) === true).length,
      awayCount: members.filter((m) => movedTowardRange(m) === false).length,
    });
  }

  const rest = changes.filter((c) => !claimed.has(c.canonical));
  if (rest.length) {
    groups.push({
      key: "other",
      changes: [...rest],
      towardCount: rest.filter((m) => movedTowardRange(m) === true).length,
      awayCount: rest.filter((m) => movedTowardRange(m) === false).length,
    });
  }
  return groups;
}

/**
 * A factual, verdict-free movement line for a related group (or "" for none).
 * OVERNIGHT2 Task 23: states BOTH directions — what moved toward the range and what
 * moved away — since both are what the reader actually wants to see over time. Still
 * pure counts of the numbers, never a verdict on the reader (9.3, T2).
 */
export function groupMovementLine(g: AnnualGroup): string {
  if (!g.relation) return "";
  const n = g.changes.length;
  const names = g.changes.map((c) => c.canonical).join(", ");
  const toward = g.towardCount;
  const away = g.awayCount;
  let moved: string;
  if (toward === n) moved = `all ${n} have moved toward their range`;
  else if (toward > 0 && away > 0)
    moved = `${toward} moved toward their range and ${away} moved away`;
  else if (toward > 0) moved = `${toward} of the ${n} have moved toward their range`;
  else if (away > 0)
    moved = away === n ? `all ${n} have moved away from their range` : `${away} of the ${n} have moved away from their range`;
  else moved = `these have moved`;
  return `${names} are ${g.relation.label}, read together ${g.relation.readTogether} [${g.relation.citation}] — ${moved}.`;
}
