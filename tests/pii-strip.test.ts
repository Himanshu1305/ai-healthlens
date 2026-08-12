import { describe, it, expect } from "vitest";
import {
  buildSanitizedContext,
  mapParameterName,
  parseValue,
} from "@/lib/pipeline/pii-strip";
import type { CandidateRow, SanitizedContext } from "@/lib/types";

const REF_YEAR = 2026;

function row(partial: Partial<CandidateRow>): CandidateRow {
  return {
    rawName: "",
    rawValue: "",
    confidence: 0.9,
    sourceLocation: "p1",
    qualityFlags: [],
    ...partial,
  };
}

describe("buildSanitizedContext — positive", () => {
  it("valid rows produce the exact expected SanitizedContext", () => {
    const rows: CandidateRow[] = [
      row({ rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17 }),
      row({ rawName: "Fasting Glucose", rawValue: "110", unit: "mg/dL", printedRangeLow: 70, printedRangeHigh: 100 }),
    ];
    const out = buildSanitizedContext(rows, {
      yearOfBirth: 1990,
      sex: "male",
      knownConditions: ["Diabetes"],
      reportType: "blood",
      referenceYear: REF_YEAR,
    });

    const expected: SanitizedContext = {
      ageRange: "36-45",
      sex: "male",
      knownConditions: ["diabetes"],
      reportType: "blood",
      parameters: [
        { name: "Hemoglobin", value: 13.5, unit: "g/dL", refLow: 13, refHigh: 17, refSource: "printed_range", flag: "borderline_low" },
        { name: "Fasting Glucose", value: 110, unit: "mg/dL", refLow: 70, refHigh: 100, refSource: "printed_range", flag: "high" },
      ],
    };
    expect(out).toEqual(expected);
  });

  it("allowlisted conditions pass (normalized)", () => {
    const out = buildSanitizedContext([], {
      knownConditions: ["Hypertension", "hypothyroidism"],
      reportType: "blood",
      referenceYear: REF_YEAR,
    });
    expect(out.knownConditions).toEqual(["hypertension", "hypothyroidism"]);
  });
});

describe("buildSanitizedContext — negative (no PII escapes)", () => {
  it("a name embedded in a raw parameter name never appears in output", () => {
    const rows = [
      row({ rawName: "Hemoglobin Dr. Sharma", rawValue: "14", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17 }),
    ];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters[0].name).toBe("Hemoglobin");
    expect(JSON.stringify(out).toLowerCase()).not.toContain("sharma");
  });

  it("a non-allowlisted condition carrying a name is dropped entirely", () => {
    const out = buildSanitizedContext([], {
      knownConditions: ["my neighbor Ramesh has flu"],
      reportType: "blood",
      referenceYear: REF_YEAR,
    });
    expect(out.knownConditions).toEqual([]);
    expect(JSON.stringify(out).toLowerCase()).not.toContain("ramesh");
  });

  it("free-text rows (unrecognized names) are dropped, content absent", () => {
    const rows = [
      row({ rawName: "Patient Name: Rajesh Kumar", rawValue: "n/a" }),
      row({ rawName: "Referred by Dr. Mehta", rawValue: "12" }),
    ];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters).toEqual([]);
    const s = JSON.stringify(out).toLowerCase();
    expect(s).not.toContain("rajesh");
    expect(s).not.toContain("mehta");
  });

  it("an Aadhaar-like id placed as a value never becomes a numeric value", () => {
    const rows = [
      row({ rawName: "Hemoglobin", rawValue: "1234 5678 9012", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17 }),
    ];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters).toEqual([]); // PII-shaped value → row dropped
    expect(JSON.stringify(out)).not.toContain("9012");
  });

  it("a phone in a unit field is stripped from the output", () => {
    const rows = [
      row({ rawName: "Hemoglobin", rawValue: "14", unit: "9876543210", printedRangeLow: 13, printedRangeHigh: 17 }),
    ];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters[0].unit).toBe("");
    expect(JSON.stringify(out)).not.toContain("9876543210");
  });
});

describe("buildSanitizedContext — edge", () => {
  it("empty rows array → no parameters", () => {
    const out = buildSanitizedContext([], { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters).toEqual([]);
  });

  it("missing yearOfBirth → ageRange unspecified", () => {
    const out = buildSanitizedContext([], { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.ageRange).toBe("unspecified");
  });

  it("a minor's birth year → minor band", () => {
    const out = buildSanitizedContext([], { yearOfBirth: 2015, reportType: "blood", referenceYear: REF_YEAR });
    expect(out.ageRange).toBe("minor");
  });

  it("missing sex → unspecified; 'other' → unspecified", () => {
    expect(buildSanitizedContext([], { reportType: "blood", referenceYear: REF_YEAR }).sex).toBe("unspecified");
    expect(buildSanitizedContext([], { sex: "other", reportType: "blood", referenceYear: REF_YEAR }).sex).toBe("unspecified");
  });

  it("absurd values pass through numerically without crashing", () => {
    const rows = [
      row({ rawName: "Hemoglobin", rawValue: "-5", printedRangeLow: 13, printedRangeHigh: 17 }),
      row({ rawName: "Creatinine", rawValue: "1000000000", printedRangeLow: 0.6, printedRangeHigh: 1.3 }),
    ];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters.map((p) => p.value)).toEqual([-5, 1000000000]);
  });

  it("duplicate parameter names are both retained", () => {
    const rows = [
      row({ rawName: "Hemoglobin", rawValue: "13", printedRangeLow: 13, printedRangeHigh: 17 }),
      row({ rawName: "Hgb", rawValue: "14", printedRangeLow: 13, printedRangeHigh: 17 }),
    ];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters).toHaveLength(2);
    expect(out.parameters.every((p) => p.name === "Hemoglobin")).toBe(true);
  });

  it("an invalid reportType is coerced to a safe enum value", () => {
    const out = buildSanitizedContext([], { reportType: "totally-made-up" as string, referenceYear: REF_YEAR });
    expect(["blood", "urine", "ecg_text", "radiology_text"]).toContain(out.reportType);
  });

  it("a missing printed range → refSource none and flag unparsed", () => {
    const rows = [row({ rawName: "Hemoglobin", rawValue: "14" })];
    const out = buildSanitizedContext(rows, { reportType: "blood", referenceYear: REF_YEAR });
    expect(out.parameters[0].refSource).toBe("none");
    expect(out.parameters[0].flag).toBe("unparsed");
  });
});

describe("helpers", () => {
  it("mapParameterName maps synonyms and rejects unknowns", () => {
    expect(mapParameterName("HbA1c")).toBe("HbA1c");
    expect(mapParameterName("Glycated Hemoglobin")).toBe("HbA1c");
    expect(mapParameterName("LDL Cholesterol")).toBe("LDL Cholesterol");
    expect(mapParameterName("Total Cholesterol")).toBe("Total Cholesterol");
    expect(mapParameterName("Patient Address")).toBeNull();
  });

  it("parseValue rejects PII-shaped strings", () => {
    expect(parseValue("13.5")).toBe(13.5);
    expect(parseValue("1,200")).toBe(1200);
    expect(parseValue("9876543210")).toBeNull(); // phone
    expect(parseValue("1234 5678 9012")).toBeNull(); // aadhaar
    expect(parseValue("not-a-number")).toBeNull();
  });
});
