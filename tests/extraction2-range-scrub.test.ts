/**
 * tests/extraction2-range-scrub.test.ts — the two MedPlus re-upload bugs.
 * BUG 1: reference ranges were redacted by the narrative scrubber's date pattern.
 * BUG 2: no-data summary/morphology rows rendered as "Couldn't read this value".
 */
import { describe, it, expect } from "vitest";
import { scrubForExtraction } from "@/lib/pipeline/structured-candidates";
import { scrubNarrative } from "@/lib/pipeline/scrub";
import { computeFlag } from "@/lib/pipeline/flagging";
import { dedupeMatches, isEmptyRow } from "@/lib/pipeline/dedupe";
import { validateEvidence, notAParameterReason } from "@/lib/pipeline/evidence-validator";
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";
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
function erow(p: Partial<ExtractedRow>): ExtractedRow {
  return {
    name: "Calcium", sourceText: "Calcium 8.5 mg/dL 8.8-10.6", resultType: "numeric",
    value: 8.5, valueText: null, valueOperator: "none", unit: "mg/dL", refLow: 8.8, refHigh: 10.6,
    refText: "8.8-10.6", confidence: "high", ...p,
  };
}

describe("BUG 1 — reference ranges bypass the narrative scrubber (positive)", () => {
  it("8.8-10.6 survives scrubForExtraction intact (was corrupted to '[redacted].6')", () => {
    const clean = scrubForExtraction("Calcium 8.5 mg/dL 8.8-10.6", null);
    expect(clean).toContain("8.8-10.6");
    expect(clean).not.toContain("[redacted]");
  });

  it("8.8-10.6 → refLow 8.8, refHigh 10.6; Calcium 8.5 flags borderline-low against it", () => {
    const row = erow({});
    const { valid } = validateEvidence([row], "Calcium 8.5 mg/dL 8.8-10.6");
    expect(valid).toHaveLength(1);
    expect(valid[0].refLow).toBe(8.8);
    expect(valid[0].refHigh).toBe(10.6);
    expect(computeFlag(8.5, 8.8, 10.6)).toBe("borderline_low"); // 8.5 is within 5% of 8.8
  });

  it("scrub.ts continues to do its actual job — a real date in narrative IS redacted", () => {
    expect(scrubNarrative("Reviewed by patient on 12/05/1990").clean).toContain("[redacted]");
    expect(scrubNarrative("DOB: 03-08-1975").clean).toContain("[redacted]");
  });
});

describe("BUG 1 — negative (critical): structured numeric fields cannot carry PII", () => {
  it("a row NAMED like a phone number is rejected by the NOT_A_PARAMETER net", () => {
    expect(notAParameterReason("9876543210")).toMatch(/phone/i);
  });

  it("PII-shaped ref_text with an UNGROUNDED range bound is rejected (X5 numeric-only)", () => {
    // A range bound that does not appear in sourceText/refText is an invented range.
    const row = erow({ sourceText: "Calcium 8.5 mg/dL", refText: "Contact Dr Sharma", refLow: 8.8, refHigh: 10.6 });
    const { valid, rejected } = validateEvidence([row], "Calcium 8.5 mg/dL");
    expect(valid).toHaveLength(0);
    expect(rejected[0].reason).toMatch(/refLow|refHigh/);
  });

  it("a value that is a PII-shaped number not in the evidence is rejected (X4)", () => {
    const row = erow({ name: "Serum X", value: 9876543210, sourceText: "Serum X result pending", refLow: null, refHigh: null, refText: null });
    expect(validateEvidence([row], "Serum X result pending").valid).toHaveLength(0);
  });
});

describe("BUG 1 — edge: many range shapes survive", () => {
  for (const r of ["1.2-15.0", "3.5-12.5", "0.5-1.5", "10-20", "0.35-5.50"]) {
    it(`range "${r}" survives scrubForExtraction`, () => {
      expect(scrubForExtraction(`Param 1.0 u ${r}`, null)).toContain(r);
    });
  }
  it("a genuine date-like range shape 11-12-13 is handled without crash and preserved", () => {
    expect(scrubForExtraction("Param 5 u 11-12-13", null)).toContain("11-12-13");
  });
});

describe("BUG 2 — empty rows dropped in dedupe", () => {
  it("negative: a no-value + no-range + no-unit row is dropped (never rendered)", () => {
    const rows = [
      pm({ rawName: "Platelet Count", canonicalValue: 1.61, unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4, matchMethod: "exact", flag: "normal" }),
      pm({ rawName: "Platelets", canonicalValue: null, unit: "", refLow: null, refHigh: null, qualityFlags: ["qualitative"] }),
      pm({ rawName: "RBCs", canonicalValue: null, unit: "", refLow: null, refHigh: null, qualityFlags: ["qualitative"] }),
    ];
    const out = dedupeMatches(rows);
    const names = out.map((m) => m.rawName);
    expect(names).toContain("Platelet Count");
    expect(names).not.toContain("Platelets");
    expect(names).not.toContain("RBCs");
  });

  it("isEmptyRow: true for no-data; false when a value is present", () => {
    expect(isEmptyRow(pm({ canonicalValue: null, unit: "", refLow: null, refHigh: null }))).toBe(true);
    expect(isEmptyRow(pm({ canonicalValue: 5, unit: "", refLow: null, refHigh: null }))).toBe(false);
  });

  it("edge: a row with a VALUE but no range is KEPT (not dropped by the empty-row rule)", () => {
    const out = dedupeMatches([pm({ rawName: "Serum Osmolality", canonicalValue: 289, unit: "mOsm/kg", matchMethod: "exact" })]);
    expect(out.map((m) => m.rawName)).toContain("Serum Osmolality");
  });

  it("edge: a parameter appearing twice where BOTH rows have data keeps the richer one", () => {
    const out = dedupeMatches([
      pm({ rawName: "Haemoglobin", parameterId: "hb", canonicalValue: 13.2, unit: "", refLow: null, refHigh: null, matchMethod: "exact" }),
      pm({ rawName: "Haemoglobin", parameterId: "hb", canonicalValue: 13.2, unit: "g/dL", refLow: 13, refHigh: 17, matchMethod: "exact" }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].unit).toBe("g/dL");
    expect(out[0].refLow).toBe(13);
  });
});
