/**
 * FIXES4 Phase 9 — the annual review that says WHAT changed and WHAT it relates
 * to (finding O). The pattern layer applied to change over time: changes grouped
 * by cited relation, movement shown against the range, and NO verdict on the
 * reader ("your health improved" is forbidden — only which numbers moved and what
 * those markers are read for).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  groupAnnualChanges,
  groupMovementLine,
  movedTowardRange,
  type AnnualChange,
} from "@/lib/engagement/annual-review-groups";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

const C = (
  canonical: string,
  from: number,
  to: number,
  unit: string,
  refLow: number | null,
  refHigh: number | null,
): AnnualChange => ({ canonical, from, to, unit, refLow, refHigh });

const VERDICT = /your health (has )?improved|you are healthier|your heart health|you('| a)re (now )?healthier|getting healthier/i;

describe("FIXES4 P9 positive: grouped, cited, movement against range", () => {
  it("changes are grouped by a cited relation (not a flat list)", () => {
    // Vitamin B12 + MCV are a cited combination rule (BSH).
    const groups = groupAnnualChanges([
      C("Vitamin B12", 150, 260, "pg/mL", 200, 900),
      C("MCV", 102, 95, "fL", 80, 100),
    ]);
    const related = groups.find((g) => g.relation);
    expect(related).toBeTruthy();
    expect(related!.changes.map((c) => c.canonical).sort()).toEqual(["MCV", "Vitamin B12"]);
    expect(related!.relation!.citation).toBeTruthy();
  });

  it("the relation line names what moved + what the markers relate to, cited", () => {
    const groups = groupAnnualChanges([
      C("Vitamin B12", 150, 260, "pg/mL", 200, 900),
      C("MCV", 102, 95, "fL", 80, 100),
    ]);
    const line = groupMovementLine(groups.find((g) => g.relation)!);
    expect(line).toMatch(/Vitamin B12/);
    expect(line).toMatch(/read together/);
    expect(line).toMatch(/moved toward their range/);
    expect(line).toMatch(/\[[^\]]+\]/); // carries a citation
  });

  it("movement toward the range is computed correctly", () => {
    expect(movedTowardRange(C("x", 150, 260, "u", 200, 900))).toBe(true); // 150→260 enters range
    expect(movedTowardRange(C("x", 260, 150, "u", 200, 900))).toBe(false); // moved away
    expect(movedTowardRange(C("x", 150, 160, "u", null, null))).toBeNull(); // no range
  });
});

describe("FIXES4 P9 negative (critical): no verdict on the reader", () => {
  it("the movement line never states a verdict about the reader's health", () => {
    const groups = groupAnnualChanges([
      C("Total Cholesterol", 244, 190, "mg/dL", 0, 200),
      C("Triglycerides", 185, 140, "mg/dL", 0, 150),
    ]);
    for (const g of groups) expect(groupMovementLine(g)).not.toMatch(VERDICT);
  });

  it("the annual review page + groups module carry no verdict language", () => {
    expect(read("app/(app)/annual-review/page.tsx")).not.toMatch(VERDICT);
    expect(read("lib/engagement/annual-review-groups.ts")).not.toMatch(VERDICT);
  });

  it("a relation is never invented — it only comes from a cited combination rule", () => {
    // Two UNRELATED parameters do not get a fabricated relation.
    // NIGHT5: Vitamin D + TSH are now a cited rule (vitd-tsh), so use a pair no
    // combination rule links — Vitamin D + Sodium — to prove nothing is fabricated.
    const groups = groupAnnualChanges([
      C("Vitamin D (25-OH)", 15, 28, "ng/mL", 30, 100),
      C("Sodium", 130, 132, "mmol/L", 135, 145),
    ]);
    // They fall into the "other" group with no relation (no invented meaning).
    expect(groups.every((g) => !g.relation)).toBe(true);
  });
});

describe("FIXES4 P9 edge", () => {
  it("a worsened value is shown honestly (moved away), no alarm", () => {
    const groups = groupAnnualChanges([C("LDL Cholesterol", 100, 165, "mg/dL", 0, 100)]);
    expect(movedTowardRange(groups[0].changes[0])).toBe(false);
    // No verdict, no alarm word.
    expect(groupMovementLine(groups[0])).not.toMatch(VERDICT);
  });

  it("zero changes produce no groups; the page keeps its single-report + empty states", () => {
    expect(groupAnnualChanges([])).toEqual([]);
    const page = read("app/(app)/annual-review/page.tsx");
    expect(page).toContain('data-testid="annual-single-report"');
    expect(page).toContain('data-testid="annual-empty"');
  });

  it("a change with no range still lists (no ValueLine), never fabricating a range", () => {
    const groups = groupAnnualChanges([C("Some Marker", 10, 20, "u", null, null)]);
    expect(groups[0].changes[0].refLow).toBeNull();
    // The page only renders a ValueLine when both bounds exist.
    expect(read("app/(app)/annual-review/page.tsx")).toMatch(/c\.refLow !== null && c\.refHigh !== null/);
  });
});
