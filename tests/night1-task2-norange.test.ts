/**
 * tests/night1-task2-norange.test.ts — NIGHT1 Task 2. A numeric parameter with
 * NO printed reference range (both ref_low and ref_high null) must: render its
 * value, show no range, carry no out-of-range flag, and never be counted in the
 * out-of-range total. This is distinct from the one-sided case (fix-6: null low,
 * present high → "<X").
 *
 * Evidence (current behaviour, verified before writing — no production change
 * needed): flagFromBounds returns "unparsed" on both-null bounds (never coerces
 * null→0); the summary buckets "unparsed" as uncomparable (not outside);
 * buildResultsView sets hasRange=false; synthesis isFlagged/isComparable exclude
 * it. These tests lock that behaviour in. The five 1mg panel examples (eAG,
 * SGOT/SGPT ratio, eGFR, %B, %S) all arrive this way.
 */
import { describe, it, expect } from "vitest";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { computeSummary } from "@/lib/results/summary";
import { buildReportSummary, type SynthParam } from "@/lib/results/synthesis";

const noRangeRow = (raw: string, value: number): DbReportParameter => ({
  parameter_id: null, raw_name: raw, value, canonical_value: value, unit: "",
  ref_low: null, ref_high: null, ref_source: "none", ref_text: null,
  flag: flagFromBounds(value, null, null), quality_flags: [], parameters: null,
});

const FIVE = [
  ["eAG", 128], ["SGOT/SGPT Ratio", 1.2], ["eGFR", 92],
  ["Beta Cell Function (%B)", 187], ["Insulin Sensitivity (%S)", 21.6],
] as const;

describe("Task 2 — no printed reference range", () => {
  it("POSITIVE: value renders, hasRange is false, flag is unparsed (no false flag)", () => {
    for (const [raw, value] of FIVE) {
      const p = buildResultsView([noRangeRow(raw, value)], null).params[0];
      expect(p.value, raw).toBe(value); // value preserved
      expect(p.hasRange, raw).toBe(false); // no range
      expect(p.flag, raw).toBe("unparsed"); // never low/high
    }
  });

  it("NEGATIVE: null is never coerced to 0 and compared (no high/low from a 0 bound)", () => {
    // A positive value with both bounds null must NOT become "high" via a 0 upper bound.
    expect(flagFromBounds(92, null, null)).toBe("unparsed");
    expect(flagFromBounds(0.0001, null, null)).toBe("unparsed");
    expect(flagFromBounds(1e9, null, null)).toBe("unparsed");
  });

  it("NEGATIVE: not counted in the out-of-range total; not in Part A", () => {
    const params: SynthParam[] = FIVE.map(([c, v]) => ({
      canonical: c, value: v, unit: "", flag: "unparsed", refLow: null, refHigh: null,
    }));
    const s = buildReportSummary(params);
    expect(s.flaggedCount).toBe(0);
    expect(s.comparableCount).toBe(0); // none are comparable
    expect(s.partA).toHaveLength(0);
    expect(s.partAOverflow).toBe(0);

    const rows = FIVE.map(([raw, value]) => noRangeRow(raw, value));
    const view = buildResultsView(rows, null);
    const sum = computeSummary(view.params);
    expect(sum.outside).toBe(0);
    expect(sum.above).toBe(0);
    expect(sum.below).toBe(0);
    expect(sum.uncomparable).toBe(FIVE.length); // accounted for, but uncomparable
  });

  it("EDGE: one-sided ranges still flag against the printed bound (distinct from both-null)", () => {
    // fix-6 case: null low, present high → compares only against the high bound.
    expect(flagFromBounds(80, null, 55)).toBe("high"); // GGT 80 (<55) → high
    expect(flagFromBounds(40, null, 55)).toBe("normal"); // within the printed upper bound
    // present low, null high → compares only against the low bound.
    expect(flagFromBounds(30, 40, null)).toBe("low");
  });

  it("EDGE: both bounds present but equal, and the 0/0 artefact, are unparsed", () => {
    expect(flagFromBounds(5, 0, 0)).toBe("unparsed"); // 0/0 artefact
    // both equal (non-zero): a value off the point is comparable; on the point normal.
    expect(flagFromBounds(5, 5, 5)).toBe("normal");
    expect(flagFromBounds(6, 5, 5)).toBe("high");
  });

  it("EDGE: empty-string range behaves like null (no range, unparsed)", () => {
    const row: DbReportParameter = {
      parameter_id: null, raw_name: "eGFR", value: 92, canonical_value: 92, unit: "",
      ref_low: null, ref_high: null, ref_source: "none", ref_text: "", flag: "unparsed",
      quality_flags: [], parameters: null,
    };
    const p = buildResultsView([row], null).params[0];
    expect(p.hasRange).toBe(false);
    expect(p.flag).toBe("unparsed");
  });
});
