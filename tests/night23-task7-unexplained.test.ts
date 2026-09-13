/**
 * tests/night23-task7-unexplained.test.ts — NIGHT23 Task 7. A Tier-2 parameter is
 * no longer "unexplained"; the unexplained (Tier-3) count excludes it.
 */
import { describe, it, expect } from "vitest";
import { unexplainedParameters } from "@/lib/parameters/fallback-tier";

const params = [
  { canonical: "Hemoglobin", hasPage: true }, // Tier 1
  { canonical: "Novel Marker", hasPage: false }, // Tier 2 (has fallback)
  { canonical: "Mystery Test", hasPage: false }, // Tier 3
];
const fallbacks = new Map([["Novel Marker", "Novel Marker is a measure of X, used by labs to assess Y."]]);

describe("Task 7 — unexplained (Tier 3) set", () => {
  it("POSITIVE: only the Tier-3 parameter is unexplained", () => {
    expect(unexplainedParameters(params, fallbacks)).toEqual(["Mystery Test"]);
  });
  it("NEGATIVE: a Tier-2 parameter (has a fallback) is NOT counted", () => {
    expect(unexplainedParameters(params, fallbacks)).not.toContain("Novel Marker");
    expect(unexplainedParameters(params, fallbacks)).not.toContain("Hemoglobin");
  });
  it("EDGE: all Tier 2 → empty; all Tier 3 → all listed", () => {
    const allFb = new Map([["A", "A is a measure of x, used by labs to assess y."], ["B", "B is a measure of x, used by labs to assess y."]]);
    expect(unexplainedParameters([{ canonical: "A", hasPage: false }, { canonical: "B", hasPage: false }], allFb)).toEqual([]);
    expect(unexplainedParameters([{ canonical: "A", hasPage: false }, { canonical: "B", hasPage: false }], new Map())).toEqual(["A", "B"]);
  });
  it("EDGE: a whitespace-only fallback is treated as no fallback (still Tier 3)", () => {
    expect(unexplainedParameters([{ canonical: "A", hasPage: false }], new Map([["A", "   "]]))).toEqual(["A"]);
  });
});
