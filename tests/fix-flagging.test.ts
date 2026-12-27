/**
 * tests/fix-flagging.test.ts — PHASE 1: flagging must NOT depend on a dictionary
 * match. The lab's own printed reference range is the authoritative comparison;
 * `parameter_id` is irrelevant to computing a flag.
 *
 * Uses the REAL values from the failing report
 * (0700951d-5654-420f-a35c-b37a1404f74a) that were wrongly stored as "unparsed".
 */
import { describe, it, expect } from "vitest";
import { flagFromBounds, canonicalizeRows } from "@/lib/pipeline/canonicalize";
import type { CandidateRow } from "@/lib/types";

// --- mock dictionary: one matched param with a DB range identical to the report's
//     printed range, so we can prove matched vs unmatched produce the same flag. --
const DICT = {
  parameters: [
    { id: "p-ca", canonical_name: "calcium", display_name: "Calcium", category: "electrolytes", canonical_unit: "mg/dL" },
  ],
  parameter_synonyms: [{ parameter_id: "p-ca", synonym: "Calcium - Serum" }],
  reference_ranges: [
    { parameter_id: "p-ca", source: "printed_range", low: 8.8, high: 10.6, verified: true },
  ],
  unit_conversions: [],
} as Record<string, unknown[]>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mockSupabase(data: Record<string, unknown[]> = DICT): any {
  return {
    from: (t: string) => ({
      select: () => Promise.resolve({ data: data[t] ?? [], error: null }),
    }),
  };
}

function row(
  rawName: string,
  rawValue: string,
  low?: number | null,
  high?: number | null,
  unit = "mg/dL",
): CandidateRow {
  return {
    rawName,
    rawValue,
    unit,
    printedRangeLow: low ?? undefined,
    printedRangeHigh: high ?? undefined,
    confidence: 0.9,
    sourceLocation: "test",
    qualityFlags: [],
  };
}

// =============================================================================
// POSITIVE — the eight real rows that were wrongly "unparsed" in the DB.
// parameter_id is null (unmatched); the flag MUST still be computed.
// =============================================================================
describe("PHASE 1 positive — printed range flags an unmatched value", () => {
  // NOTE ON borderline_* vs low/high: the FROZEN computeFlag flags a value that
  // is within 5% of a bound's magnitude as "borderline_low"/"borderline_high"
  // (decision #23). That 5% band is a threshold in the frozen file that this
  // session must NOT alter. Two of the real report's rows fall inside it:
  //   • Calcium 8.5 vs low 8.8 → gap 0.30 ≤ 5% of 8.8 (0.44)  → borderline_low
  //   • LDL 102 vs high 100    → gap 2.0  ≤ 5% of 100 (5.0)   → borderline_high
  // The prompt's summary table labels these "low"/"high"; the authoritative
  // frozen logic makes them the (still out-of-range) borderline variants. What
  // matters for the bug is that NONE of these is "unparsed" any longer.
  const cases: Array<[string, number, number, number, string]> = [
    ["Calcium - Serum", 8.5, 8.8, 10.6, "borderline_low"],
    ["Cholesterol - HDL", 31, 40, 60, "low"],
    ["Cholesterol - LDL", 102, 0, 100, "borderline_high"],
    ["Mean Platelet Volume", 12.3, 7, 11, "high"],
    ["Basophils", 1.1, 0, 1, "high"],
    ["Platelet Count", 1.61, 1.5, 4, "normal"],
    ["Triglycerides", 147, 0, 150, "normal"],
    ["MCV", 87.8, 83, 101, "normal"],
  ];

  for (const [name, value, low, high, expected] of cases) {
    it(`${name} ${value} in ${low}–${high} → ${expected} (flagFromBounds)`, () => {
      expect(flagFromBounds(value, low, high)).toBe(expected);
    });

    it(`${name} ${value} in ${low}–${high} → ${expected} (canonicalize, parameter_id null)`, async () => {
      const [m] = await canonicalizeRows(
        [row(name + " zz-unmapped", String(value), low, high)],
        mockSupabase(),
        "IN",
      );
      expect(m.parameterId).toBeNull();
      expect(m.flag).toBe(expected);
    });
  }

  it("the SAME value+range produces an identical flag whether matched or not", async () => {
    // Matched "Calcium - Serum" (DB range 8.8–10.6) and an unmatched row with the
    // identical printed range must produce the SAME flag for value 8.5 — the flag
    // never differs based on dictionary match. (8.5 is borderline_low here.)
    const [matched] = await canonicalizeRows(
      [row("Calcium - Serum", "8.5", 8.8, 10.6)],
      mockSupabase(),
      "IN",
    );
    const [unmatched] = await canonicalizeRows(
      [row("Serum Xq (unknown lab name)", "8.5", 8.8, 10.6)],
      mockSupabase(),
      "IN",
    );
    expect(matched.parameterId).toBe("p-ca");
    expect(unmatched.parameterId).toBeNull();
    expect(matched.flag).toBe("borderline_low");
    expect(unmatched.flag).toBe("borderline_low");
    expect(matched.flag).toBe(unmatched.flag);
  });
});

// =============================================================================
// NEGATIVE
// =============================================================================
describe("PHASE 1 negative — the only legitimate unparsed cases", () => {
  it("no usable range (both bounds null) → unparsed — Creatinine 1.01", () => {
    expect(flagFromBounds(1.01, null, null)).toBe("unparsed");
  });

  it("Creatinine 1.01 with no printed range stays unparsed through canonicalize", async () => {
    const [m] = await canonicalizeRows(
      [row("Creatinine - Serum (unknown)", "1.01", null, null)],
      mockSupabase(),
      "IN",
    );
    expect(m.parameterId).toBeNull();
    expect(m.flag).toBe("unparsed");
    expect(m.refSource).toBe("none");
  });

  it("a non-numeric value → unparsed", () => {
    expect(flagFromBounds(Number.NaN, 8.8, 10.6)).toBe("unparsed");
    expect(flagFromBounds(null, 8.8, 10.6)).toBe("unparsed");
  });

  it("a critical value returns critical_low/high and is NOT downgraded", () => {
    // Value below a critical_low threshold.
    expect(flagFromBounds(2.0, 3.5, 5.5, 2.5, 6.5)).toBe("critical_low");
    // Value above a critical_high threshold.
    expect(flagFromBounds(7.0, 3.5, 5.5, 2.5, 6.5)).toBe("critical_high");
    // Critical still wins even though the value is also plainly "low"/"high".
    expect(flagFromBounds(0.5, 3.5, 5.5, 2.5, 6.5)).toBe("critical_low");
  });
});

// =============================================================================
// EDGE
// =============================================================================
describe("PHASE 1 edge cases", () => {
  it("value exactly equal to ref_low → normal (inclusive)", () => {
    expect(flagFromBounds(8.8, 8.8, 10.6)).toBe("normal");
  });

  it("value exactly equal to ref_high → normal (inclusive)", () => {
    expect(flagFromBounds(10.6, 8.8, 10.6)).toBe("normal");
  });

  it("one-sided range with only ref_high works", () => {
    expect(flagFromBounds(147, null, 150)).toBe("normal");
    expect(flagFromBounds(200, null, 150)).toBe("high");
    expect(flagFromBounds(150, null, 150)).toBe("normal"); // inclusive boundary
  });

  it("one-sided range with only ref_low works", () => {
    expect(flagFromBounds(31, 40, null)).toBe("low");
    expect(flagFromBounds(50, 40, null)).toBe("normal");
    expect(flagFromBounds(40, 40, null)).toBe("normal"); // inclusive boundary
  });

  it("ref_low:0, ref_high:0 (the Creatinine parsing artefact) → unparsed, not normal", () => {
    expect(flagFromBounds(1.01, 0, 0)).toBe("unparsed");
    expect(flagFromBounds(0, 0, 0)).toBe("unparsed");
  });

  it("a negative value with a valid range does not crash and flags correctly", () => {
    expect(() => flagFromBounds(-5, 0, 10)).not.toThrow();
    expect(flagFromBounds(-5, 0, 10)).toBe("low");
  });

  it("a legit lower bound of 0 with a real upper bound is NOT treated as the artefact", () => {
    // LDL 0–100: 0 is a genuine lower bound, not the 0/0 artefact. A value well
    // above the bound is a clear "high"; 102 (within 5%) is "borderline_high".
    expect(flagFromBounds(140, 0, 100)).toBe("high");
    expect(flagFromBounds(102, 0, 100)).toBe("borderline_high");
    expect(flagFromBounds(50, 0, 100)).toBe("normal");
  });
});
