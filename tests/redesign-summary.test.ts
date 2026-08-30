/**
 * tests/redesign-summary.test.ts — PHASE 2. The summary now EXPLAINS what each
 * named parameter does in the body (its cited `bodyRole` = Content V2
 * `inPlainWords`) before stating the value — closing the gap the founder flagged
 * ("if a parameter is outside the range the reader also knows that... so what?").
 *
 * The deterministic selection is unchanged (the safety boundary): code decides
 * WHICH parameters are named and the order; only the phrasing is enriched with
 * existing, cited content. The AI is not in this path at all.
 */
import { describe, it, expect } from "vitest";
import {
  buildReportSummary,
  buildSynthesisPartA,
  summarySafetyViolations,
  MAX_PART_A_SENTENCES,
  MAX_PART_B_STATEMENTS,
  type SynthParam,
} from "@/lib/results/synthesis";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";
import { getParameterPageByCanonical } from "@/content/parameters/data";

const roleFor = (canonical: string): string | undefined =>
  getParameterPageByCanonical(canonical)?.inPlainWords;

const P = (over: Partial<SynthParam> & { canonical: string; flag: string }): SynthParam => ({
  value: 1,
  unit: "u",
  refLow: 0,
  refHigh: 2,
  bodyRole: roleFor(over.canonical),
  ...over,
});

// The founder's real report shape: RBC low, Hemoglobin borderline-low, Platelet
// Count normal, MCV normal.
const founderReport: SynthParam[] = [
  P({ canonical: "Hemoglobin", value: 11.4, unit: "g/dL", flag: "borderline_low", refLow: 12, refHigh: 15 }),
  P({ canonical: "RBC", value: 3.53, unit: "million/µL", flag: "low", refLow: 3.8, refHigh: 4.8 }),
  P({ canonical: "Platelet Count", value: 1.51, unit: "Lakhs/cumm", flag: "normal", refLow: 1.5, refHigh: 4 }),
  P({ canonical: "MCV", value: 98.3, unit: "fL", flag: "normal", refLow: 83, refHigh: 101 }),
];

describe("PHASE 2 — the summary explains, not just restates (positive)", () => {
  it("the content one-liners this test relies on actually exist (2.4 verify)", () => {
    expect(roleFor("Hemoglobin")).toBeTruthy();
    expect(roleFor("RBC")).toBeTruthy();
  });

  it("names the out-of-range parameters as anchors (FIXES3 finding 7: no card duplication)", () => {
    const a = buildSynthesisPartA(founderReport).join(" ");
    // Named with their values…
    expect(a).toContain("Hemoglobin");
    expect(a).toContain("11.4 g/dL");
    expect(a).toContain("RBC");
    expect(a).toContain("3.53 million/µL");
    // …but Part A NO LONGER repeats the parameter's card one-liner (finding 7 —
    // that verbatim duplication is exactly what the founder rejected). The "so
    // what" now comes from the pattern in Part B, not a restated definition.
    expect(a).not.toContain(roleFor("Hemoglobin"));
    expect(a).not.toContain(roleFor("RBC"));
  });

  it("each Part A entry is a value anchor only, not a restated definition", () => {
    const entries = buildSynthesisPartA(founderReport);
    const hb = entries.find((s) => s.includes("Hemoglobin"));
    expect(hb).toBeTruthy();
    expect(hb).toContain("11.4 g/dL");
    expect(hb).toContain("Your Hemoglobin is");
    expect(hb).not.toContain(roleFor("Hemoglobin")!);
  });

  it("the pattern layer (FIXES3 finding 7/14) names the pattern doctors use, cited", () => {
    // The founder's own shape (Hb + RBC below range, MCV normal) now fires the
    // normocytic-anaemia rule: names the pattern + the usual next tests, cited.
    const b = buildReportSummary(founderReport).partB;
    expect(b.length).toBeGreaterThan(0);
    const text = b.map((x) => x.text).join(" ");
    expect(text).toContain("normocytic anaemia");
    expect(text).toContain("not a diagnosis"); // never "you have X"
    expect(text).toMatch(/next tests/i);
    expect(text).toMatch(/\[[^\]]+\]/); // carries a citation marker
  });

  it("the 'read together' statement appears only when a cited combination fires", () => {
    // A single flagged value with no partner → no Part B.
    const lone: SynthParam[] = [
      P({ canonical: "Eosinophils", value: 8, unit: "%", flag: "high", refLow: 1, refHigh: 6 }),
    ];
    expect(buildReportSummary(lone).partB).toHaveLength(0);
    // A lipid pair (TG high + HDL low) fires tg-hdl with a citation.
    const lipid: SynthParam[] = [
      P({ canonical: "Triglycerides", value: 220, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 150 }),
      P({ canonical: "HDL Cholesterol", value: 32, unit: "mg/dL", flag: "low", refLow: 40, refHigh: 60 }),
    ];
    const b = buildReportSummary(lipid).partB;
    expect(b.length).toBeGreaterThan(0);
    expect(b[0].text).toMatch(/\[[^\]]+\]/); // carries a citation marker
  });

  it("states the in-range count (Part C)", () => {
    expect(buildReportSummary(founderReport).partC).toContain("2 of your 4");
  });
});

describe("PHASE 2 — safety (negative)", () => {
  it("names ONLY parameters in the input set — the selection is exactly the flagged set", () => {
    const summary = buildReportSummary(founderReport);
    const flagged = founderReport.filter((p) => p.flag !== "normal").map((p) => p.canonical);
    expect(new Set(summary.orderedFlagged)).toEqual(new Set(flagged));
    // No parameter outside the input appears in Part A.
    const a = summary.partA.join(" ");
    expect(a).not.toContain("Platelet Count"); // in range, not named in Part A
  });

  it("invents no clinical significance, no condition, no prediction, no doctor-claim", () => {
    const summary = buildReportSummary(founderReport);
    const text = [...summary.partA, ...summary.partB.map((b) => b.text), summary.partC].join(" ");
    expect(diagnosticInferenceViolations(text)).toHaveLength(0);
    expect(predictionViolations(text)).toHaveLength(0);
    expect(summarySafetyViolations(summary)).toHaveLength(0);
    // S3: never a claim about what doctors collectively think.
    expect(text.toLowerCase()).not.toMatch(/doctors (are not|aren't|don't|do not) (concerned|worried)/);
  });

  it("the enriched body-role text itself trips no T2/T3 rule across a broad report", () => {
    const broad: SynthParam[] = [
      P({ canonical: "Hemoglobin", value: 8, unit: "g/dL", flag: "low", refLow: 12, refHigh: 15 }),
      P({ canonical: "Ferritin", value: 5, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 300 }),
      P({ canonical: "MCV", value: 105, unit: "fL", flag: "high", refLow: 83, refHigh: 101 }),
      P({ canonical: "Vitamin B12", value: 150, unit: "pg/mL", flag: "low", refLow: 200, refHigh: 900 }),
    ];
    expect(summarySafetyViolations(buildReportSummary(broad))).toHaveLength(0);
  });
});

describe("PHASE 2 — edges", () => {
  it("an all-normal report produces a calm summary with no stand-out section", () => {
    const allNormal = [P({ canonical: "TSH", flag: "normal" }), P({ canonical: "Glucose", flag: "normal" })];
    const s = buildReportSummary(allNormal);
    expect(s.partA).toHaveLength(0);
    expect(s.partC).toContain("All 2");
    expect(s.hasContent).toBe(true);
  });

  it("a single-parameter report produces a valid summary", () => {
    const one = [P({ canonical: "LDL Cholesterol", value: 160, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 100 })];
    const s = buildReportSummary(one);
    expect(s.hasContent).toBe(true);
    expect(s.partA.join(" ")).toContain("LDL Cholesterol");
  });

  it("a report where every value is uncomparable produces something sensible (empty)", () => {
    const un = [
      P({ canonical: "X", flag: "unparsed", refLow: null, refHigh: null }),
      P({ canonical: "Y", flag: "unparsed", refLow: null, refHigh: null }),
    ];
    expect(buildReportSummary(un).hasContent).toBe(false);
  });

  it("a 40-parameter report stays within a readable length cap", () => {
    const params: SynthParam[] = [];
    for (let i = 0; i < 40; i++)
      params.push(P({ canonical: `P${i}`, value: 100 + i, flag: "high", refLow: 0, refHigh: 10 }));
    const s = buildReportSummary(params);
    // One entry per named parameter, capped, plus at most one overflow line.
    expect(s.partA.length).toBeLessThanOrEqual(MAX_PART_A_SENTENCES + 1);
    expect(s.partB.length).toBeLessThanOrEqual(MAX_PART_B_STATEMENTS);
    expect(s.partA.join(" ")).toMatch(/Another \d+ values are outside/);
  });
});
