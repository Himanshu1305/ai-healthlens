import { describe, it, expect } from "vitest";
import {
  extractCandidateRows,
  parseNumeric,
  parseRange,
} from "@/lib/pipeline/extract";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";
import type { OcrResult, CandidateRow } from "@/lib/types";

// --- mock dictionary + supabase ---------------------------------------------
const DICT = {
  parameters: [
    { id: "p-hb", canonical_name: "hemoglobin", display_name: "Hemoglobin", category: "hematology", canonical_unit: "g/dL" },
    { id: "p-glu", canonical_name: "fasting_glucose", display_name: "Fasting Glucose", category: "diabetes", canonical_unit: "mg/dL" },
  ],
  parameter_synonyms: [
    { parameter_id: "p-hb", synonym: "Hb" },
    { parameter_id: "p-hb", synonym: "Haemoglobin" },
    { parameter_id: "p-glu", synonym: "FBS" },
  ],
  reference_ranges: [
    { parameter_id: "p-glu", source: "ICMR", low: 70, high: 100, verified: true },
    { parameter_id: "p-glu", source: "WHO", low: 72, high: 99, verified: true },
  ],
  unit_conversions: [
    { parameter_id: "p-glu", from_unit: "mmol/L", to_unit: "mg/dL", factor: 18.0182 },
  ],
} as Record<string, unknown[]>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mockSupabase(data: Record<string, unknown[]> = DICT): any {
  return {
    from: (t: string) => ({
      select: () => Promise.resolve({ data: data[t] ?? [], error: null }),
    }),
  };
}

function tableOcr(rows: string[][], confidence = 0.9): OcrResult {
  return {
    rawText: rows.map((r) => r.join(" ")).join("\n"),
    avgConfidence: confidence,
    pages: [
      {
        pageNumber: 1,
        tables: [
          {
            headers: ["Test", "Result", "Unit", "Reference Range"],
            rows,
            confidence,
          },
        ],
        formFields: [],
      },
    ],
  };
}

describe("extraction — positive", () => {
  it("table extraction returns correct CandidateRows", () => {
    const ocr = tableOcr([
      ["Hemoglobin", "14.2", "g/dL", "13.0 - 17.0"],
      ["LDL Cholesterol", "148", "mg/dL", "0 - 130"],
    ]);
    const rows = extractCandidateRows(ocr);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      rawName: "Hemoglobin",
      rawValue: "14.2",
      unit: "g/dL",
      printedRangeLow: 13.0,
      printedRangeHigh: 17.0,
    });
    expect(rows[0].qualityFlags).toEqual([]);
    expect(rows[0].sourceLocation).toBe("page:1, table:0, row:0");
  });

  it("form field extraction returns correct rows", () => {
    const ocr: OcrResult = {
      rawText: "",
      avgConfidence: 0.9,
      pages: [
        {
          pageNumber: 1,
          tables: [],
          formFields: [
            { name: "Hemoglobin", value: "14.2 g/dL", confidence: 0.9 },
          ],
        },
      ],
    };
    const rows = extractCandidateRows(ocr);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rawName: "Hemoglobin", rawValue: "14.2", unit: "g/dL" });
    expect(rows[0].sourceLocation).toBe("formField:Hemoglobin");
  });
});

async function canon(rows: CandidateRow[], region: "IN" | "GLOBAL" = "GLOBAL") {
  return canonicalizeRows(rows, mockSupabase(), region);
}

function row(rawName: string, rawValue = "10", unit = "g/dL", low?: number, high?: number): CandidateRow {
  return {
    rawName,
    rawValue,
    unit,
    printedRangeLow: low,
    printedRangeHigh: high,
    confidence: 0.9,
    sourceLocation: "test",
    qualityFlags: [],
  };
}

describe("canonicalize — match ladder", () => {
  it('"Hemoglobin" matches canonical exactly', async () => {
    const [m] = await canon([row("Hemoglobin")]);
    expect(m.parameterId).toBe("p-hb");
    expect(m.canonicalName).toBe("Hemoglobin");
    expect(m.matchMethod).toBe("exact");
  });
  it('"Hb" matches via synonym', async () => {
    const [m] = await canon([row("Hb")]);
    expect(m.parameterId).toBe("p-hb");
    expect(m.matchMethod).toMatch(/^(alias|synonym)$/); // Dec 2026: curated alias now catches it first
  });
  it('"haemoglobin" (normalized) matches via synonym', async () => {
    const [m] = await canon([row("haemoglobin")]);
    expect(m.parameterId).toBe("p-hb");
    expect(m.matchMethod).toMatch(/^(alias|synonym)$/); // Dec 2026: curated alias now catches it first
  });
  it('fuzzy: "Haemoglob1n" typo matches with distance ≤ 2', async () => {
    const [m] = await canon([row("Haemoglob1n")]);
    expect(m.parameterId).toBe("p-hb");
    expect(m.matchMethod).toBe("fuzzy");
  });
  it("unit conversion mmol/L → mg/dL applies for glucose", async () => {
    const [m] = await canon([row("Fasting Glucose", "5", "mmol/L")]);
    expect(m.conversionFactor).toBeCloseTo(18.0182, 3);
    expect(m.canonicalValue).toBeCloseTo(90.091, 2);
  });
  it("ICMR range used for Indian region user", async () => {
    const [m] = await canon([row("Fasting Glucose", "94", "mg/dL")], "IN");
    expect(m.refSource).toBe("ICMR");
    expect(m.refLow).toBe(70);
    expect(m.refHigh).toBe(100);
  });
  it("WHO range used for global user", async () => {
    const [m] = await canon([row("Fasting Glucose", "94", "mg/dL")], "GLOBAL");
    expect(m.refSource).toBe("WHO");
    expect(m.refHigh).toBe(99);
  });
});

describe("canonicalize + extraction — negative", () => {
  it('"XYZ123" returns matchMethod = unmatched', async () => {
    const [m] = await canon([row("XYZ123")]);
    expect(m.parameterId).toBeNull();
    expect(m.matchMethod).toBe("unmatched");
    expect(m.flag).toBe("unparsed");
  });
  it("non-numeric value gets value_not_numeric quality flag", () => {
    const rows = extractCandidateRows(tableOcr([["Hemoglobin", "abc", "g/dL", "13-17"]]));
    expect(rows[0].qualityFlags).toContain("value_not_numeric");
  });
  it("confidence < 0.6 gets low_confidence quality flag", () => {
    const rows = extractCandidateRows(tableOcr([["Hemoglobin", "14.2", "g/dL", "13-17"]], 0.5));
    expect(rows[0].qualityFlags).toContain("low_confidence");
  });
  it("missing printed range → refSource none (matched, no DB range)", async () => {
    const [m] = await canon([row("Hemoglobin", "14.2", "g/dL")]);
    expect(m.refSource).toBe("none");
  });
  it("missing range yields missing_range quality flag", () => {
    const rows = extractCandidateRows(tableOcr([["Hemoglobin", "14.2", "g/dL", ""]]));
    expect(rows[0].qualityFlags).toContain("missing_range");
  });
});

describe("extraction — edges", () => {
  it("empty rawName → dropped (not in output)", () => {
    const rows = extractCandidateRows(tableOcr([["", "14.2", "g/dL", "13-17"], ["Hemoglobin", "14.2", "g/dL", "13-17"]]));
    expect(rows).toHaveLength(1);
    expect(rows[0].rawName).toBe("Hemoglobin");
  });
  it('rawValue "0" (valid zero) → accepted, not treated as empty', () => {
    expect(parseNumeric("0")).toBe(0);
    const rows = extractCandidateRows(tableOcr([["Hemoglobin", "0", "g/dL", "13-17"]]));
    expect(rows[0].qualityFlags).not.toContain("value_not_numeric");
  });
  it('rawValue "< 0.5" → parsed as 0.5', () => {
    expect(parseNumeric("< 0.5")).toBe(0.5);
  });
  it('rawValue ">200" → parsed as 200', () => {
    expect(parseNumeric(">200")).toBe(200);
  });
  it("range separator dash is not read as a negative sign", () => {
    expect(parseRange("13.0 - 17.0")).toEqual({ low: 13.0, high: 17.0 });
    expect(parseRange("< 5.7")).toEqual({ high: 5.7 });
    expect(parseRange("> 40")).toEqual({ low: 40 });
  });
  it("duplicate parameter names in same report → both kept", async () => {
    const matches = await canon([row("Hemoglobin", "14.2"), row("Hemoglobin", "13.9")]);
    expect(matches).toHaveLength(2);
    expect(matches.every((m) => m.parameterId === "p-hb")).toBe(true);
  });
});
