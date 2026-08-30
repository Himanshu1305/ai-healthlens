import { describe, it, expect } from "vitest";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";
import {
  buildCompareChangeSummary,
  MAX_COMPARE_CHANGES,
} from "@/lib/compare/summary";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { diagnosticInferenceViolations } from "@/lib/content/synthesis-safety";

/**
 * Finding 14 (comparison side) — the change summary must read the change AS A
 * WHOLE (the pattern the current values form, cited) and must NOT restate the
 * one-liner the compare table already shows.
 */
const roleOf = (c: string) => getParameterPageByCanonical(c)?.inPlainWords ?? "";

// Two reports where the current (newest) values form the normocytic-anaemia
// pattern (Hb + RBC below range, MCV normal), and both moved since last time.
function reports(): CompareReportInput[] {
  return [
    {
      id: "new", report_date: "2026-08-01", created_at: "2026-08-01", patientName: "Asha",
      params: [
        { canonical: "Hemoglobin", category: "cbc", value: 11.4, unit: "g/dL", flag: "borderline_low", refLow: 12, refHigh: 15 },
        { canonical: "RBC", category: "cbc", value: 3.53, unit: "million/µL", flag: "low", refLow: 3.8, refHigh: 4.8 },
        { canonical: "MCV", category: "cbc", value: 98.3, unit: "fL", flag: "normal", refLow: 83, refHigh: 101 },
      ],
    },
    {
      id: "old", report_date: "2026-02-01", created_at: "2026-02-01", patientName: null,
      params: [
        { canonical: "Hemoglobin", category: "cbc", value: 13.0, unit: "g/dL", flag: "normal", refLow: 12, refHigh: 15 },
        { canonical: "RBC", category: "cbc", value: 4.2, unit: "million/µL", flag: "normal", refLow: 3.8, refHigh: 4.8 },
        { canonical: "MCV", category: "cbc", value: 90, unit: "fL", flag: "normal", refLow: 83, refHigh: 101 },
      ],
    },
  ];
}

describe("fixes3 compare summary — positive", () => {
  it("produces a change summary that names the pattern of the current values, cited", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()));
    const patternText = s.patterns.map((p) => p.text).join(" ");
    expect(s.patterns.length).toBeGreaterThan(0);
    expect(patternText).toContain("normocytic anaemia");
    expect(patternText).toMatch(/\[[^\]]+\]/); // citation marker
    expect(s.steady).toBeTruthy(); // what stayed steady
  });
});

describe("fixes3 compare summary — negative", () => {
  it("no change sentence is duplicated from the table one-liners", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()));
    const changeText = s.changes.map((c) => c.text).join(" ");
    for (const name of ["Hemoglobin", "RBC", "MCV"]) {
      const ol = roleOf(name);
      if (ol) expect(changeText).not.toContain(ol);
    }
  });

  it("attributes no condition to the reader and invents no trend significance", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()));
    const text = [
      ...s.changes.map((c) => c.text),
      ...s.patterns.map((p) => p.text),
      s.steady,
    ].join(" ");
    expect(diagnosticInferenceViolations(text)).toHaveLength(0);
    expect(text).toContain("not a diagnosis");
    expect(text.toLowerCase()).not.toContain("you have");
  });
});

describe("fixes3 compare summary — edges", () => {
  it("two reports with no meaningful change produce an honest 'little changed'", () => {
    const same: CompareReportInput[] = [
      { id: "n", report_date: "2026-08-01", created_at: "2026-08-01", patientName: null,
        params: [{ canonical: "TSH", category: "thyroid", value: 2.0, unit: "µIU/mL", flag: "normal", refLow: 0.4, refHigh: 4 }] },
      { id: "o", report_date: "2026-02-01", created_at: "2026-02-01", patientName: null,
        params: [{ canonical: "TSH", category: "thyroid", value: 2.0, unit: "µIU/mL", flag: "normal", refLow: 0.4, refHigh: 4 }] },
    ];
    const s = buildCompareChangeSummary(buildComparison(same));
    expect(s.changes).toHaveLength(0); // nothing moved
    expect(s.steady).toBeTruthy(); // but the steady state is stated
  });

  it("a parameter present in only one report is not treated as a change", () => {
    const rr = reports();
    rr[0].params.push({ canonical: "Ferritin", category: "iron", value: 40, unit: "ng/mL", flag: "normal", refLow: 30, refHigh: 300 });
    const s = buildCompareChangeSummary(buildComparison(rr));
    expect(s.changes.map((c) => c.canonical)).not.toContain("Ferritin");
    expect(s.changes.length).toBeLessThanOrEqual(MAX_COMPARE_CHANGES);
  });
});
