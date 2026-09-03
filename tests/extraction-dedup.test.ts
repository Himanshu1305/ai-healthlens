/**
 * tests/extraction-dedup.test.ts — EXTRACTION Phase 4: Medplus prints a page-1
 * SUMMARY (often no range) and a later DETAIL page (full range + interpretation).
 * Dedup keeps ONE row, preferring the detail page's richer range (E7), never drops
 * a parameter that appears on multiple pages, and flags a genuine value discrepancy
 * for review instead of silently picking one.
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
    printedRangeText: undefined,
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
const summary = (over: Partial<ParameterMatch>) =>
  match({ sourceLocation: "rawText:line:3", ...over }); // page-1 summary, seen first
const detail = (over: Partial<ParameterMatch>) =>
  match({ sourceLocation: "rawText:line:80", ...over }); // detail page, later

describe("Phase 4 — positive", () => {
  it("summary (no range) + detail (with range), same value → one row with the detail's range", () => {
    const rows = dedupeMatches([
      summary({ rawName: "Platelet Count", parameterId: "plt", canonicalValue: 4.73, unit: "Lakhs/cumm", refLow: null, refHigh: null }),
      detail({ rawName: "Platelet Count", parameterId: "plt", canonicalValue: 4.73, unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4.0, refSource: "printed_range", printedRangeText: "1.5-4.0" }),
    ]);
    expect(rows.length).toBe(1);
    expect(rows[0].refLow).toBe(1.5);
    expect(rows[0].refHigh).toBe(4.0);
    expect(rows[0].unit).toBe("Lakhs/cumm");
  });
});

describe("Phase 4 — negative (critical)", () => {
  it("the summary's TRUNCATED range does not override the detail's full range", () => {
    const rows = dedupeMatches([
      summary({ rawName: "Total Cholesterol", parameterId: "chol", canonicalValue: 164, refLow: null, refHigh: 200, refSource: "printed_range", printedRangeText: "<200" }),
      detail({ rawName: "Total Cholesterol", parameterId: "chol", canonicalValue: 164, refLow: null, refHigh: 200, refSource: "printed_range", printedRangeText: "Desirable: <200 · Borderline: 200-239 · High: >=240" }),
    ]);
    expect(rows.length).toBe(1);
    // The richer banded text (the detail page) is the one that survives.
    expect(rows[0].printedRangeText).toMatch(/Borderline/);
  });

  it("NO parameter is silently dropped when it appears on multiple pages", () => {
    const rows = dedupeMatches([
      summary({ rawName: "Glucose", parameterId: "glu", canonicalValue: 122 }),
      detail({ rawName: "Glucose", parameterId: "glu", canonicalValue: 122, refLow: 70, refHigh: 100, refSource: "printed_range" }),
    ]);
    expect(rows.length).toBe(1); // merged, not dropped
    expect(rows[0].refLow).toBe(70);
  });

  it("a genuine value discrepancy across pages is flagged, never silently picked", () => {
    const rows = dedupeMatches([
      summary({ rawName: "Platelet Count", parameterId: "plt", canonicalValue: 4.73, refLow: 1.5, refHigh: 4.0 }),
      detail({ rawName: "Platelet Count", parameterId: "plt", canonicalValue: 4.75, refLow: 1.5, refHigh: 4.0 }),
    ]);
    // Both copies are kept (nothing silently discarded) and both are flagged.
    expect(rows.length).toBe(2);
    for (const r of rows) expect(r.qualityFlags).toContain("value_mismatch");
  });
});

describe("Phase 4 — edge", () => {
  it("a parameter on THREE pages collapses to one row with the richest data", () => {
    const rows = dedupeMatches([
      summary({ rawName: "RBC", parameterId: "rbc", canonicalValue: 4.31, refLow: null, refHigh: null }),
      detail({ rawName: "RBC", parameterId: "rbc", canonicalValue: 4.31, unit: "Millions/cumm", refLow: 3.8, refHigh: 4.8, refSource: "printed_range", printedRangeText: "3.8-4.8" }),
      match({ rawName: "RBC", parameterId: "rbc", canonicalValue: 4.31, sourceLocation: "rawText:line:120", unit: "Millions/cumm" }),
    ]);
    expect(rows.length).toBe(1);
    expect(rows[0].refLow).toBe(3.8);
    expect(rows[0].refHigh).toBe(4.8);
    expect(rows[0].unit).toBe("Millions/cumm");
  });

  it("when the SUMMARY has the range but the DETAIL does not, the row with more data wins", () => {
    const rows = dedupeMatches([
      summary({ rawName: "TSH", parameterId: "tsh", canonicalValue: 2.1, refLow: 0.4, refHigh: 4.0, refSource: "printed_range", printedRangeText: "0.4-4.0" }),
      detail({ rawName: "TSH", parameterId: "tsh", canonicalValue: 2.1, refLow: null, refHigh: null }),
    ]);
    expect(rows.length).toBe(1);
    expect(rows[0].refLow).toBe(0.4);
    expect(rows[0].refHigh).toBe(4.0);
  });

  it("a single-page report (distinct parameters) is unaffected — nothing merges", () => {
    const rows = dedupeMatches([
      match({ rawName: "Sodium", parameterId: "na", canonicalValue: 140 }),
      match({ rawName: "Potassium", parameterId: "k", canonicalValue: 4.2 }),
      match({ rawName: "Chloride", parameterId: "cl", canonicalValue: 102 }),
    ]);
    expect(rows.length).toBe(3);
    for (const r of rows) expect(r.qualityFlags).not.toContain("value_mismatch");
  });
});
