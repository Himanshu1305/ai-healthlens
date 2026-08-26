/**
 * tests/fix-dedup.test.ts — PHASE 2: deduplicate parameters read from multiple
 * pages (page-1 summary table + detailed panel page). One row per parameter per
 * report; the more complete copy wins and fields are merged, never lost.
 */
import { describe, it, expect } from "vitest";
import { dedupeMatches } from "@/lib/pipeline/dedupe";
import type { ParameterMatch } from "@/lib/types";

function match(over: Partial<ParameterMatch>): ParameterMatch {
  return {
    rawName: "Param",
    rawValue: "1",
    unit: "mg/dL",
    printedRangeLow: undefined,
    printedRangeHigh: undefined,
    confidence: 0.9,
    sourceLocation: "page:1, table:0, row:0",
    qualityFlags: [],
    parameterId: null,
    canonicalName: null,
    category: null,
    canonicalUnit: null,
    conversionFactor: null,
    canonicalValue: 1,
    refLow: null,
    refHigh: null,
    criticalLow: null,
    criticalHigh: null,
    refSource: "none",
    flag: "unparsed",
    matchMethod: "unmatched",
    ...over,
  };
}

// The three real duplicate pairs from the failing report — one with a unit, one
// with missing_unit.
function pair(name: string, pid: string, value: number, unit: string) {
  const withUnit = match({
    rawName: name,
    parameterId: pid,
    canonicalName: name,
    matchMethod: "exact",
    canonicalValue: value,
    unit,
    refLow: null,
    refHigh: null,
    sourceLocation: "page:1, table:0, row:0",
    qualityFlags: [],
    flag: "unparsed",
  });
  const missingUnit = match({
    rawName: name,
    parameterId: pid,
    canonicalName: name,
    matchMethod: "exact",
    canonicalValue: value,
    unit: "",
    refLow: null,
    refHigh: null,
    sourceLocation: "page:4, table:1, row:2",
    qualityFlags: ["missing_unit"],
    flag: "unparsed",
  });
  return { withUnit, missingUnit };
}

describe("PHASE 2 positive — merge duplicate rows", () => {
  it("Cholesterol - Total 162 (unit + missing_unit) → one row keeping mg/dL", () => {
    const { withUnit, missingUnit } = pair("Cholesterol - Total", "p-tc", 162, "mg/dL");
    const out = dedupeMatches([withUnit, missingUnit]);
    expect(out).toHaveLength(1);
    expect(out[0].unit).toBe("mg/dL");
    expect(out[0].canonicalValue).toBe(162);
  });

  it("Hemoglobin 15.1 dedupes to one row keeping the unit", () => {
    const { withUnit, missingUnit } = pair("Hemoglobin", "p-hb", 15.1, "g/dL");
    const out = dedupeMatches([missingUnit, withUnit]); // order-independent
    expect(out).toHaveLength(1);
    expect(out[0].unit).toBe("g/dL");
  });

  it("Hemoglobin A1c 6.9 dedupes to one row keeping the unit", () => {
    const { withUnit, missingUnit } = pair("Hemoglobin A1c", "p-a1c", 6.9, "%");
    const out = dedupeMatches([withUnit, missingUnit]);
    expect(out).toHaveLength(1);
    expect(out[0].unit).toBe("%");
  });

  it("a row with a range and a row without merge to keep the range", () => {
    const withRange = match({
      rawName: "Glucose",
      parameterId: "p-glu",
      canonicalValue: 95,
      unit: "",
      refLow: 70,
      refHigh: 100,
      refSource: "printed_range",
      sourceLocation: "page:2",
    });
    const withUnit = match({
      rawName: "Glucose",
      parameterId: "p-glu",
      canonicalValue: 95,
      unit: "mg/dL",
      refLow: null,
      refHigh: null,
      refSource: "none",
      sourceLocation: "page:1",
    });
    const out = dedupeMatches([withUnit, withRange]);
    expect(out).toHaveLength(1);
    expect(out[0].unit).toBe("mg/dL"); // kept from withUnit
    expect(out[0].refLow).toBe(70); // kept from withRange
    expect(out[0].refHigh).toBe(100);
    expect(out[0].flag).toBe("normal"); // recomputed from the merged range
  });

  it("dedup preserves the higher extraction_confidence", () => {
    const a = match({ parameterId: "p-x", canonicalValue: 5, confidence: 0.6, sourceLocation: "page:1" });
    const b = match({ parameterId: "p-x", canonicalValue: 5, confidence: 0.95, unit: "", sourceLocation: "page:2" });
    const out = dedupeMatches([a, b]);
    expect(out).toHaveLength(1);
    expect(out[0].confidence).toBe(0.95);
  });
});

describe("PHASE 2 negative — never over-merge", () => {
  it("same parameter, DIFFERENT values (fasting vs post-prandial) are both kept", () => {
    const fasting = match({ parameterId: "p-glu", canonicalName: "Glucose", canonicalValue: 92, rawName: "Glucose Fasting" });
    const pp = match({ parameterId: "p-glu", canonicalName: "Glucose", canonicalValue: 150, rawName: "Glucose PP" });
    const out = dedupeMatches([fasting, pp]);
    expect(out).toHaveLength(2);
    expect(out.map((m) => m.canonicalValue ?? 0).sort((x, y) => x - y)).toEqual([92, 150]);
  });

  it("two different parameters with similar names are never merged", () => {
    const hdl = match({ parameterId: "p-hdl", rawName: "Cholesterol - HDL", canonicalValue: 31 });
    const ldl = match({ parameterId: "p-ldl", rawName: "Cholesterol - LDL", canonicalValue: 102 });
    const out = dedupeMatches([hdl, ldl]);
    expect(out).toHaveLength(2);
  });

  it("dedup does not reduce a report to zero rows", () => {
    const out = dedupeMatches([match({ parameterId: "p-a", canonicalValue: 1 })]);
    expect(out.length).toBeGreaterThan(0);
  });
});

describe("PHASE 2 edge cases", () => {
  it("three copies of the same parameter dedupe to one", () => {
    const base = { parameterId: "p-tc", canonicalName: "Total Cholesterol", canonicalValue: 162 };
    const out = dedupeMatches([
      match({ ...base, unit: "", sourceLocation: "page:5" }),
      match({ ...base, unit: "mg/dL", sourceLocation: "page:1" }),
      match({ ...base, unit: "", sourceLocation: "page:3" }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].unit).toBe("mg/dL");
  });

  it("rows differing only in whitespace/case in raw_name are the same identity (unmatched)", () => {
    const a = match({ parameterId: null, rawName: "Serum  Calcium", canonicalValue: 8.5, unit: "mg/dL" });
    const b = match({ parameterId: null, rawName: "serum calcium", canonicalValue: 8.5, unit: "" });
    const out = dedupeMatches([a, b]);
    expect(out).toHaveLength(1);
  });

  it("a report with no duplicates is unchanged (count in == count out)", () => {
    const rows = [
      match({ parameterId: "p-a", canonicalValue: 1 }),
      match({ parameterId: "p-b", canonicalValue: 2 }),
      match({ parameterId: "p-c", canonicalValue: 3 }),
    ];
    const out = dedupeMatches(rows);
    expect(out).toHaveLength(rows.length);
  });

  it("deduplication is idempotent — running it twice gives the same result", () => {
    const { withUnit, missingUnit } = pair("Hemoglobin", "p-hb", 15.1, "g/dL");
    const once = dedupeMatches([withUnit, missingUnit]);
    const twice = dedupeMatches(once);
    expect(twice).toEqual(once);
  });
});
