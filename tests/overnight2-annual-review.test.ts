/**
 * tests/overnight2-annual-review.test.ts — OVERNIGHT2 Task 23. The annual review
 * already groups changes by cited relation, shows movement against the range with a
 * ValueLine, and states no verdict (FIXES4 finding O). This adds the BOTH-directions
 * movement summary the founder wanted: what moved TOWARD its range AND what moved
 * AWAY — factual counts of the numbers, never a verdict on the reader.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  groupAnnualChanges,
  groupMovementLine,
  movedTowardRange,
  type AnnualChange,
} from "@/lib/engagement/annual-review-groups";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/(app)/annual-review/page.tsx"), "utf8");

// A change helper: canonical, from, to, unit, refLow, refHigh.
const C = (canonical: string, from: number, to: number, refLow: number, refHigh: number): AnnualChange =>
  ({ canonical, from, to, unit: "u", refLow, refHigh }) as AnnualChange;

const VERDICT = /\b(you are|you're|your health is|good news|bad news|concerning|worrying|healthy|unhealthy|at risk)\b/i;

describe("OVERNIGHT2 Task 23 — positive", () => {
  it("a mixed lipid group states BOTH what moved toward and what moved away", () => {
    // Triglycerides move toward range; HDL moves away — the cited tg-hdl lipid rule.
    const groups = groupAnnualChanges([
      C("Triglycerides", 250, 120, 0, 150), // 250→120 enters range (toward)
      C("HDL Cholesterol", 55, 30, 40, 100), // 55→30 leaves range (away)
    ]);
    const lipid = groups.find((g) => g.relation);
    expect(lipid, "a cited lipid relation group").toBeTruthy();
    expect(lipid!.towardCount).toBe(1);
    expect(lipid!.awayCount).toBe(1);
    const line = groupMovementLine(lipid!);
    expect(line).toMatch(/moved toward their range/);
    expect(line).toMatch(/moved away/);
    expect(line).toMatch(/\[[^\]]+\]/); // cited
  });

  it("computes toward vs away correctly", () => {
    expect(movedTowardRange(C("x", 260, 190, 0, 200))).toBe(true);
    expect(movedTowardRange(C("x", 90, 180, 0, 100))).toBe(false);
  });

  it("the page groups changes, shows a ValueLine and a single-report empty state", () => {
    expect(page).toMatch(/groupAnnualChanges/);
    expect(page).toMatch(/groupMovementLine/);
    expect(page).toMatch(/<ValueLine/);
    expect(page).toMatch(/data-testid="annual-single-report"/);
    expect(page).toMatch(/data-testid="annual-group"/);
  });
});

describe("OVERNIGHT2 Task 23 — negative", () => {
  it("the movement line never states a verdict about the reader (both directions)", () => {
    const groups = groupAnnualChanges([
      C("Total Cholesterol", 260, 190, 0, 200),
      C("LDL Cholesterol", 90, 180, 0, 100),
    ]);
    for (const g of groups) expect(groupMovementLine(g)).not.toMatch(VERDICT);
  });
});
