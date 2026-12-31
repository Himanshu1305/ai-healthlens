/**
 * tests/extraction2-schema.test.ts — EXTRACTION2 Phase 1. The Layer 1 schema +
 * client. The injected StructuredInvoke never hits the live API.
 */
import { describe, it, expect } from "vitest";
import { EXTRACTION_SCHEMA } from "@/lib/pipeline/extraction-schema";
import { structuredExtract, type StructuredInvoke } from "@/lib/pipeline/structured-extract";

const ORDER = [
  "name", "sourceText", "resultType", "value", "valueText",
  "valueOperator", "unit", "refLow", "refHigh", "refText", "rangeFromTable", "labNote", "confidence",
];

function okInvoke(rows: unknown[]): StructuredInvoke {
  return async () => ({ text: JSON.stringify({ parameters: rows }), tokensIn: 100, tokensOut: 50 });
}

const SIMPLE_ROW = {
  name: "Haemoglobin", sourceText: "Haemoglobin 13.2 g/dL 13.0 - 17.0",
  resultType: "numeric", value: 13.2, valueText: null, valueOperator: "none",
  unit: "g/dL", refLow: 13.0, refHigh: 17.0, refText: "13.0 - 17.0", confidence: "high",
};

describe("Phase 1 — positive", () => {
  it("the schema is a valid JSON-Schema-shaped object", () => {
    expect(EXTRACTION_SCHEMA.type).toBe("object");
    expect(EXTRACTION_SCHEMA.required).toContain("parameters");
    const items = EXTRACTION_SCHEMA.properties.parameters.items;
    expect(items.type).toBe("object");
    expect(Object.keys(items.properties)).toEqual(ORDER);
  });

  it("propertyOrdering is present and identity → evidence → derived", () => {
    const items = EXTRACTION_SCHEMA.properties.parameters.items;
    expect(items.propertyOrdering).toEqual(ORDER);
    // identity first, evidence second (the correctness-critical pair).
    expect(items.propertyOrdering[0]).toBe("name");
    expect(items.propertyOrdering[1]).toBe("sourceText");
    expect(items.required).toEqual(ORDER);
  });

  it("the client returns typed rows for a simple fixture", async () => {
    const rows = await structuredExtract("Haemoglobin 13.2 g/dL 13.0 - 17.0", okInvoke([SIMPLE_ROW]));
    expect(rows).not.toBeNull();
    expect(rows).toHaveLength(1);
    expect(rows![0].name).toBe("Haemoglobin");
    expect(rows![0].value).toBe(13.2);
    expect(rows![0].refHigh).toBe(17.0);
  });
});

describe("Phase 1 — negative (critical)", () => {
  it("a malformed (non-JSON) model response does not crash — returns null", async () => {
    const bad: StructuredInvoke = async () => ({ text: "sorry, I cannot do that", tokensIn: 1, tokensOut: 1 });
    const rows = await structuredExtract("some document", bad);
    expect(rows).toBeNull();
  });

  it("three failures trigger the fallback path (returns null → Layer 4)", async () => {
    let calls = 0;
    const throwing: StructuredInvoke = async () => {
      calls++;
      throw new Error("500 internal error");
    };
    const rows = await structuredExtract("some document", throwing);
    expect(rows).toBeNull();
    // callWithKeyFailover may add a fallback attempt per try; at least the 3 tries ran.
    expect(calls).toBeGreaterThanOrEqual(3);
  });

  it("the schema requires sourceText (emission-order safety)", () => {
    const items = EXTRACTION_SCHEMA.properties.parameters.items;
    expect(items.required).toContain("sourceText");
    expect(items.propertyOrdering).toContain("sourceText");
  });
});

describe("Phase 1 — edge", () => {
  it("an empty document returns an empty array, not an error", async () => {
    const rows = await structuredExtract("   ", okInvoke([SIMPLE_ROW]));
    expect(rows).toEqual([]);
  });

  it("a document with 60 parameters returns all of them", async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      ...SIMPLE_ROW, name: `Param ${i + 1}`, sourceText: `Param ${i + 1} ${i} 0-100`, value: i,
    }));
    const rows = await structuredExtract("big doc", okInvoke(many));
    expect(rows).toHaveLength(60);
  });

  it("a token-limit / truncated response is handled cleanly (null, no crash)", async () => {
    // A truncated JSON body — JSON.parse throws; handled as a retryable failure.
    const truncated: StructuredInvoke = async () => ({
      text: '{"parameters": [{"name": "Haemog', tokensIn: 8000, tokensOut: 8192,
    });
    const rows = await structuredExtract("big doc", truncated);
    expect(rows).toBeNull();
  });
});
