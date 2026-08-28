/**
 * tests/bugfix-summary.test.ts — BUG 7: the results summary must LEAD with how
 * many results are outside the range, then break it down. Borderline and
 * critical values fold into above/below (not a separate "slightly outside"
 * line), matching the founder's expectation, while the accounting stays exact.
 */
import { describe, it, expect } from "vitest";
import {
  computeSummary,
  summaryAccountsForAll,
  type ParamLike,
} from "@/lib/results/summary";

function p(flag: string): ParamLike {
  return { canonical: "X", value: 1, unit: "", refLow: 0, refHigh: 2, flag };
}

/**
 * The observed 32-parameter report: Calcium (borderline_low), LDL
 * (borderline_high), HDL (low), HbA1c (high), Basophils (high), MPV (high) →
 * 4 above, 2 below, 6 outside; 4 uncomparable; 22 within.
 */
function observedReport(): ParamLike[] {
  return [
    p("borderline_low"), // Calcium — below
    p("borderline_high"), // LDL — above
    p("low"), // HDL — below
    p("high"), // HbA1c — above
    p("high"), // Basophils — above
    p("high"), // MPV — above
    ...Array.from({ length: 4 }, () => p("unparsed")), // uncomparable
    ...Array.from({ length: 22 }, () => p("normal")), // within
  ];
}

describe("bugfix-summary: the observed report (positive)", () => {
  const s = computeSummary(observedReport());

  it("6 of 32 results are outside the range", () => {
    expect(s.total).toBe(32);
    expect(s.outside).toBe(6);
  });

  it("the breakdown is 4 above and 2 below", () => {
    expect(s.above).toBe(4);
    expect(s.below).toBe(2);
  });

  it("22 within and 4 uncomparable", () => {
    expect(s.normal).toBe(22);
    expect(s.uncomparable).toBe(4);
  });

  it("every parameter is accounted for (outside + within + uncomparable == total)", () => {
    expect(summaryAccountsForAll(s)).toBe(true);
    expect(s.outside + s.normal + s.uncomparable).toBe(s.total);
  });
});

describe("bugfix-summary: negative — no omission, no double-count", () => {
  it("borderline values are NOT double-counted (above+below == outside == flagged)", () => {
    const s = computeSummary(observedReport());
    expect(s.above + s.below).toBe(s.outside);
    // outside equals the sum of the raw flagged buckets (borderline+low+high+crit).
    expect(s.outside).toBe(s.slightlyOutside + s.low + s.high + s.critical);
  });

  it("an all-normal report has no outside count (0)", () => {
    const s = computeSummary([p("normal"), p("normal"), p("normal")]);
    expect(s.outside).toBe(0);
    expect(s.above).toBe(0);
    expect(s.below).toBe(0);
    expect(summaryAccountsForAll(s)).toBe(true);
  });

  it("a critical value is counted in the outside/above total", () => {
    const s = computeSummary([p("critical_high"), p("normal")]);
    expect(s.outside).toBe(1);
    expect(s.above).toBe(1);
    expect(s.critical).toBe(1);
  });
});

describe("bugfix-summary: edge", () => {
  it("every parameter uncomparable → outside 0, uncomparable == total", () => {
    const s = computeSummary([p("unparsed"), p("unparsed")]);
    expect(s.outside).toBe(0);
    expect(s.uncomparable).toBe(2);
    expect(summaryAccountsForAll(s)).toBe(true);
  });

  it("exactly one flagged value → outside 1 (singular copy path)", () => {
    const s = computeSummary([p("high"), p("normal"), p("normal")]);
    expect(s.outside).toBe(1);
    expect(s.above).toBe(1);
  });

  it("a single-parameter report accounts correctly", () => {
    const s = computeSummary([p("low")]);
    expect(s.total).toBe(1);
    expect(s.outside).toBe(1);
    expect(s.below).toBe(1);
    expect(summaryAccountsForAll(s)).toBe(true);
  });
});
