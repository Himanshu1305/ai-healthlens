/**
 * tests/ranges-flag-safety.test.ts — RANGES Phase 1: the safety invariant.
 *
 * R1: a flag is NEVER assigned without a parsed reference range. R2: flagging.ts
 * stays frozen. Reproduced truth: the stored flag for the founder's lipids is
 * already "unparsed" (correct); the visible "Low" was a band label leaking into
 * the UNIT ("mg/dL Low"), which the display now sanitises so an in-range value
 * never reads as a pseudo-flag.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { computeFlag } from "@/lib/pipeline/flagging";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { sanitizeUnit } from "@/lib/results/unit";

const root = fileURLToPath(new URL("..", import.meta.url));
function row(over: Partial<DbReportParameter>): DbReportParameter {
  return {
    parameter_id: null, raw_name: "Test", value: 1, canonical_value: 1, unit: "mg/dL",
    ref_low: null, ref_high: null, ref_source: "none", flag: "unparsed", quality_flags: [],
    parameters: null, ...over,
  };
}
const only = (r: DbReportParameter) => buildResultsView([r], null).params[0];

describe("Phase 1 — positive", () => {
  it("a parameter WITH a parsed range gets a correctly computed flag", () => {
    expect(flagFromBounds(164, 0, 200)).toBe("normal"); // Total Chol vs desirable <200
    expect(flagFromBounds(26, 40, 60)).toBe("low"); // HDL below the low bound
    const p = only(row({ raw_name: "Cholesterol - Total", value: 164, ref_low: 0, ref_high: 200, ref_source: "printed_range", flag: "normal" }));
    expect(p.hasRange).toBe(true);
    expect(p.flag).toBe("normal");
  });

  it("a parameter with NO range gets no flag (unparsed) and the no-range note", () => {
    const p = only(row({ raw_name: "Cholesterol - Total", value: 164, ref_low: null, ref_high: null, flag: "unparsed" }));
    expect(p.flag).toBe("unparsed");
    expect(p.hasRange).toBe(false);
    expect(p.unparsedReason).toBe("no_range");
  });
});

describe("Phase 1 — negative (critical): no flag without a range", () => {
  it("NO code path produces a flag when ref_low AND ref_high are both null", () => {
    for (const v of [164, 26, 83, 121, 0, -5, 9999]) {
      expect(flagFromBounds(v, null, null)).toBe("unparsed");
    }
    // computeFlag itself refuses a non-finite bound.
    expect(computeFlag(164, NaN, NaN)).toBe("unparsed");
    expect(computeFlag(164, NaN, 200)).toBe("unparsed");
  });

  it("Total Cholesterol 164 with NO parsed range is not flagged Low", () => {
    expect(flagFromBounds(164, null, null)).toBe("unparsed");
    const p = only(row({ raw_name: "Cholesterol - Total", value: 164, unit: "mg/dL Low", flag: "unparsed" }));
    expect(p.flag).not.toBe("low");
    expect(p.flag).toBe("unparsed");
    // The band label no longer pollutes the displayed unit.
    expect(p.unit).toBe("mg/dL");
  });

  it("the band label is stripped from the unit so it can't read as a flag", () => {
    expect(sanitizeUnit("mg/dL Low")).toBe("mg/dL");
    expect(sanitizeUnit("mg/dL Normal")).toBe("mg/dL");
    expect(sanitizeUnit("mg/dL High risk")).toBe("mg/dL");
    expect(sanitizeUnit("mg/dl Desirable")).toBe("mg/dl");
    expect(sanitizeUnit("ng/mL Deficiency")).toBe("ng/mL");
    // A genuine unit is never altered.
    expect(sanitizeUnit("mg/dL")).toBe("mg/dL");
    expect(sanitizeUnit("Lakhs/cumm")).toBe("Lakhs/cumm");
    expect(sanitizeUnit("U/L")).toBe("U/L");
    expect(sanitizeUnit("%")).toBe("%");
  });

  it("flagging.ts is UNCHANGED (frozen — R2): the exact guards are still present", () => {
    const src = readFileSync(join(root, "lib/pipeline/flagging.ts"), "utf8");
    expect(src).toMatch(/if \(!isFiniteNumber\(value\) \|\| !isFiniteNumber\(refLow\) \|\| !isFiniteNumber\(refHigh\)\) \{\s*return "unparsed";/);
    expect(src).toMatch(/if \(refLow > refHigh\) \{\s*return "unparsed";/);
    expect(src).toContain("Only values OUTSIDE the reference range are ever flagged");
  });
});

describe("Phase 1 — edge", () => {
  it("a range with only a LOWER bound flags the printed side only", () => {
    expect(flagFromBounds(30, 40, null)).toBe("low"); // below the printed low
    expect(flagFromBounds(50, 40, null)).toBe("normal"); // absent high can't trigger
  });
  it("a range with only an UPPER bound flags the printed side only", () => {
    expect(flagFromBounds(250, null, 200)).toBe("high");
    expect(flagFromBounds(164, null, 200)).toBe("normal");
  });
  it("a range parsed but the value not numeric → unparsed (no false flag)", () => {
    const p = only(row({ raw_name: "X", value: null, canonical_value: null, ref_low: 40, ref_high: 60, ref_source: "printed_range", flag: "unparsed" }));
    expect(p.flag).toBe("unparsed");
    expect(p.unparsedReason).toBe("unreadable");
  });
  it("the 0/0 range artefact is treated as no range, never a flag", () => {
    expect(flagFromBounds(164, 0, 0)).toBe("unparsed");
  });
});
