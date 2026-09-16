/**
 * tests/night5-part-a-cap.test.ts — NIGHT5 Task 1. The results screen lists EVERY
 * flagged parameter in Part A (matching the doctor PDF), so the page passes
 * { partACap: Infinity } to buildReportSummary. With no cap, partAOverflow is 0 and
 * ReportSummary renders no "Another N values listed below ↓" overflow anchor.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildReportSummary, MAX_PART_A_SENTENCES, type SynthParam } from "@/lib/results/synthesis";

const root = fileURLToPath(new URL("..", import.meta.url));

function flagged(n: number): SynthParam[] {
  return Array.from({ length: n }, (_, i) => ({
    canonical: `Param ${i + 1}`,
    value: 999,
    unit: "u",
    flag: i % 2 === 0 ? "high" : "low",
    refLow: 1,
    refHigh: 10,
    bodyRole: `does thing ${i + 1}`,
  }));
}

describe("NIGHT5 Task 1 — Part A shows every flagged parameter on the results screen", () => {
  it("POSITIVE: 6 flagged params → all 6 in Part A, no overflow (uncapped)", () => {
    const s = buildReportSummary(flagged(6), { partACap: Infinity });
    expect(s.partA.length).toBe(6);
    expect(s.partAOverflow).toBe(0);
  });

  it("POSITIVE: 15 flagged params → all 15 in Part A, no overflow", () => {
    const s = buildReportSummary(flagged(15), { partACap: Infinity });
    expect(s.partA.length).toBe(15);
    expect(s.partAOverflow).toBe(0);
  });

  it("NEGATIVE: the old 4-item cap still applies when a finite cap is requested (PDF path unaffected uses Infinity)", () => {
    const capped = buildReportSummary(flagged(6), { partACap: MAX_PART_A_SENTENCES });
    expect(capped.partA.length).toBe(4);
    expect(capped.partAOverflow).toBe(2);
  });

  it("EDGE: exactly 4, exactly 5 flagged → all shown uncapped, overflow 0", () => {
    const four = buildReportSummary(flagged(4), { partACap: Infinity });
    expect(four.partA.length).toBe(4);
    expect(four.partAOverflow).toBe(0);
    const five = buildReportSummary(flagged(5), { partACap: Infinity });
    expect(five.partA.length).toBe(5);
    expect(five.partAOverflow).toBe(0);
  });

  it("wiring: the results page requests an uncapped Part A", () => {
    const page = readFileSync(join(root, "app/(app)/results/[id]/page.tsx"), "utf8");
    expect(page).toMatch(/buildReportSummary\(synthParams,\s*\{\s*partACap:\s*Infinity\s*\}\)/);
  });
});
