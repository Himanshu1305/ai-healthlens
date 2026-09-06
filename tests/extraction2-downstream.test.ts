/**
 * tests/extraction2-downstream.test.ts — EXTRACTION2 Phase 5. Downstream consumers
 * of the structured output: qualitative rows survive; a null-range row is
 * uncomparable (never a false "normal"); no flag on a no-range row.
 */
import { describe, it, expect } from "vitest";
import { keepQualityMatch } from "../supabase/functions/_shared/pipeline";
import { computeFlag } from "@/lib/pipeline/flagging";
import { buildReportSummary, isFlagged, type SynthParam } from "@/lib/results/synthesis";
import type { ParameterMatch } from "@/lib/types";

function pm(p: Partial<ParameterMatch>): ParameterMatch {
  return {
    rawName: "X", rawValue: "", unit: "", printedRangeLow: undefined, printedRangeHigh: undefined,
    confidence: 1, sourceLocation: "s", qualityFlags: [],
    parameterId: null, canonicalName: null, category: null, canonicalUnit: null, conversionFactor: null,
    canonicalValue: null, refLow: null, refHigh: null, criticalLow: null, criticalHigh: null,
    refSource: "none", flag: "unparsed", matchMethod: "unmatched", ...p,
  } as ParameterMatch;
}

describe("Phase 5 — qualitative rows survive keepQualityMatch (5.1)", () => {
  it("positive: an unmatched qualitative result with printed text is KEPT", () => {
    expect(keepQualityMatch(pm({ rawName: "HIV I & II", rawValue: "Non-Reactive", qualityFlags: ["qualitative", "missing_range", "missing_unit"] }))).toBe(true);
  });
  it("negative: a qualitative flag with no printed text is dropped (noise)", () => {
    expect(keepQualityMatch(pm({ rawName: "junk", rawValue: "", qualityFlags: ["qualitative"] }))).toBe(false);
  });
  it("regression: dictionary match kept; numeric noise (no value/range/unit) dropped", () => {
    expect(keepQualityMatch(pm({ matchMethod: "exact", canonicalValue: 5 }))).toBe(true);
    expect(keepQualityMatch(pm({ matchMethod: "unmatched", canonicalValue: 200, refLow: null, refHigh: null, unit: "" }))).toBe(false);
  });
});

describe("Phase 5 — no range → no flag, uncomparable not normal (5.2/5.3, X5)", () => {
  it("computeFlag with a non-finite range is 'unparsed', never 'normal' (frozen X2)", () => {
    expect(computeFlag(289, NaN, NaN)).toBe("unparsed");
    expect(computeFlag(289, Number.NaN, 100)).toBe("unparsed");
  });

  it("an 'unparsed' (no-range) flag is not counted as flagged", () => {
    expect(isFlagged("unparsed")).toBe(false);
    expect(isFlagged("normal")).toBe(false);
    expect(isFlagged("high")).toBe(true);
  });

  it("synthesis: a no-range row is neither in Part A nor claimed normal", () => {
    const params: SynthParam[] = [
      { canonical: "Serum Osmolality", value: 289, unit: "mOsm/kg", flag: "unparsed", refLow: null, refHigh: null },
    ];
    const summary = buildReportSummary(params);
    // Not flagged → not named in Part A; nothing fabricated.
    expect(summary.partA.join(" ")).not.toMatch(/osmolality/i);
    expect(summary.hasContent).toBe(false);
  });

  it("synthesis: a genuinely high row IS named in Part A", () => {
    const params: SynthParam[] = [
      { canonical: "Platelet Count", value: 4.73, unit: "Lakhs/cumm", flag: "high", refLow: 1.5, refHigh: 4.0 },
    ];
    const summary = buildReportSummary(params);
    expect(summary.partA.join(" ")).toMatch(/platelet/i);
  });
});
