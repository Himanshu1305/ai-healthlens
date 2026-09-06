/**
 * tests/extraction2-evidence.test.ts — EXTRACTION2 Phase 2. The anti-hallucination
 * layer. A row survives only if its sourceText is in the document verbatim, its
 * value appears in that snippet, its range bounds are grounded, and its name is a
 * real parameter.
 */
import { describe, it, expect } from "vitest";
import { validateEvidence, notAParameterReason } from "@/lib/pipeline/evidence-validator";
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";

function row(p: Partial<ExtractedRow>): ExtractedRow {
  return {
    name: "Haemoglobin",
    sourceText: "Haemoglobin 13.2 g/dL 13.0 - 17.0",
    resultType: "numeric",
    value: 13.2,
    valueText: null,
    valueOperator: "none",
    unit: "g/dL",
    refLow: 13.0,
    refHigh: 17.0,
    refText: "13.0 - 17.0",
    confidence: "high",
    ...p,
  };
}

const DOC = "SRL Diagnostics\nHaemoglobin 13.2 g/dL 13.0 - 17.0\nVitamin B12 420 pg/mL 211 - 911";

describe("Phase 2 — positive", () => {
  it("a row whose sourceText appears in the document passes", () => {
    const { valid, rejected } = validateEvidence([row({})], DOC);
    expect(valid).toHaveLength(1);
    expect(rejected).toHaveLength(0);
  });

  it("a row with matching value and range numbers passes", () => {
    const r = row({ name: "Vitamin B12", sourceText: "Vitamin B12 420 pg/mL 211 - 911", value: 420, refLow: 211, refHigh: 911, refText: "211 - 911", unit: "pg/mL" });
    const { valid } = validateEvidence([r], DOC);
    expect(valid).toHaveLength(1);
  });
});

describe("Phase 2 — negative (critical)", () => {
  it("a row with a fabricated sourceText is rejected", () => {
    const r = row({ sourceText: "Ferritin 45 ng/mL 30 - 400" }); // not in DOC
    const { valid, rejected } = validateEvidence([r], DOC);
    expect(valid).toHaveLength(0);
    expect(rejected[0].reason).toMatch(/not found verbatim/);
  });

  it("a row whose value does not appear in its sourceText is rejected", () => {
    const r = row({ value: 99.9 }); // sourceText has 13.2, not 99.9
    const { valid, rejected } = validateEvidence([r], DOC);
    expect(valid).toHaveLength(0);
    expect(rejected[0].reason).toMatch(/does not appear in sourceText/);
  });

  it('a row named "1mg" (lab brand) is rejected', () => {
    const r = row({ name: "1mg", sourceText: "SRL Diagnostics", value: null, resultType: "qualitative", refLow: null, refHigh: null });
    const { valid, rejected } = validateEvidence([r], DOC);
    expect(valid).toHaveLength(0);
    expect(rejected[0].reason).toMatch(/lab brand/);
  });

  it("a row with an invented range (numbers absent from evidence) is rejected", () => {
    const r = row({ sourceText: "Haemoglobin 13.2 g/dL", refLow: 12, refHigh: 15, refText: null });
    const { valid, rejected } = validateEvidence([r], DOC);
    expect(valid).toHaveLength(0);
    expect(rejected[0].reason).toMatch(/refLow|refHigh/);
  });
});

describe("Phase 2 — edge", () => {
  it("whitespace differences do not cause a false rejection", () => {
    const r = row({ sourceText: "Haemoglobin   13.2  g/dL\n13.0 - 17.0" });
    const { valid } = validateEvidence([r], DOC);
    expect(valid).toHaveLength(1);
  });

  it('value written "4.31" stored as 4.31 matches', () => {
    const doc = "RBC 4.31 Millions/cumm 3.8 - 4.8";
    const r = row({ name: "RBC", sourceText: "RBC 4.31 Millions/cumm 3.8 - 4.8", value: 4.31, unit: "Millions/cumm", refLow: 3.8, refHigh: 4.8, refText: "3.8 - 4.8" });
    expect(validateEvidence([r], doc).valid).toHaveLength(1);
  });

  it("a sourceText spanning a page break (newlines) validates", () => {
    const doc = "…page 1 end\nHaemoglobin\n13.2 g/dL\n13.0 - 17.0\npage 2…";
    const r = row({ sourceText: "Haemoglobin 13.2 g/dL 13.0 - 17.0" });
    expect(validateEvidence([r], doc).valid).toHaveLength(1);
  });

  it("a parameter legitimately named with a number is not rejected by the lab-name filter", () => {
    expect(notAParameterReason("Vitamin B12")).toBeNull();
    expect(notAParameterReason("25-Hydroxy Vitamin D (Cholecalciferol) Total, Serum")).toBeNull();
    expect(notAParameterReason("Transferrin Saturation")).toBeNull();
    // Indian thousands separator in a real value must survive.
    const doc = "Platelet Count 1,50,000 /cumm 1,50,000 - 4,50,000";
    const r = row({ name: "Platelet Count", sourceText: "Platelet Count 1,50,000 /cumm 1,50,000 - 4,50,000", value: 150000, unit: "/cumm", refLow: 150000, refHigh: 450000, refText: "1,50,000 - 4,50,000" });
    expect(validateEvidence([r], doc).valid).toHaveLength(1);
  });
});
