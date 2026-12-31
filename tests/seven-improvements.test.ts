/** 31 Dec 2026 — the seven improvements from the 18-page report review. */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dedupeMatches, isEmptyRow } from "@/lib/pipeline/dedupe";
import { middleBandFor } from "@/lib/results/bands";
import { pageFromLocation } from "@/lib/results/build";
import { pageOfSource, compactForMatch } from "@/lib/pipeline/evidence-validator";
import { buildPreview } from "@/supabase/functions/_shared/pipeline";
import type { ParameterMatch } from "@/lib/types";

const root = join(__dirname, "..");
const m = (p: Partial<ParameterMatch>): ParameterMatch => ({
  rawName: "X", rawValue: "", unit: undefined, confidence: 0.9, sourceLocation: "structured:0", qualityFlags: [],
  parameterId: null, canonicalName: null, category: null, canonicalUnit: null, conversionFactor: null,
  canonicalValue: null, refLow: null, refHigh: null, criticalLow: null, criticalHigh: null,
  refSource: "none", flag: "unparsed", matchMethod: "unmatched", ...p,
});

describe("1 — word results are kept", () => {
  it("Non-Reactive / Nil / blood group survive dedupe", () => {
    const rows = [
      m({ rawName: "HIV I & II Antibody", rawValue: "Non-Reactive", qualityFlags: ["qualitative"] }),
      m({ rawName: "Urine Protein", rawValue: "Nil", qualityFlags: ["qualitative"] }),
      m({ rawName: "Blood Group", rawValue: "B Positive", qualityFlags: ["qualitative"] }),
      m({ rawName: "TSH", rawValue: "2.0", canonicalValue: 2, unit: "uIU/mL", refLow: 0.4, refHigh: 4, flag: "normal" }),
    ];
    expect(dedupeMatches(rows).map((r) => r.rawName)).toEqual(["HIV I & II Antibody", "Urine Protein", "Blood Group", "TSH"]);
  });
  it("a truly empty stub is still dropped, and a word result never raises a value mismatch", () => {
    expect(isEmptyRow(m({ rawName: "Platelets" }))).toBe(true);
    const out = dedupeMatches([
      m({ parameterId: "g", rawName: "Glucose", rawValue: "96", canonicalValue: 96, unit: "mg/dL", refLow: 70, refHigh: 100, flag: "normal" }),
      m({ parameterId: "g", rawName: "Urine Glucose", rawValue: "Absent", qualityFlags: ["qualitative"] }),
    ]);
    expect(out).toHaveLength(2);
    expect(out.every((r) => !r.qualityFlags.includes("value_mismatch"))).toBe(true);
  });
});

describe("2 — the lab's middle band, not 'high'", () => {
  it("hs-CRP 2.4 in 'Average risk' and cholesterol 236 in 'Borderline'", () => {
    expect(middleBandFor("high", 2.4, "Low risk: < 1.0 Average risk: 1.0-3.0 High risk: > 3.0")).toBe("Average risk");
    expect(middleBandFor("high", 236, "Desirable: < 200 Borderline: 200 - 239 High: >= 240")).toBe("Borderline");
    expect(middleBandFor("high", 6.3, "Non-diabetic: < 5.7 Prediabetes: 5.7 - 6.4 Diabetes: >= 6.5")).toBe("Prediabetes");
  });
  it("the top band stays 'high'; two-band ranges and normal values are untouched", () => {
    expect(middleBandFor("high", 4.2, "Low risk: < 1.0 Average risk: 1.0-3.0 High risk: > 3.0")).toBeNull();
    expect(middleBandFor("high", 310, "Normal: < 150 Borderline: 150-199 High: 200-499")).toBeNull();
    expect(middleBandFor("low", 34, "Low risk: >= 40 High risk: < 40")).toBeNull();
    expect(middleBandFor("normal", 0.5, "Low risk: < 1.0 Average risk: 1.0-3.0 High risk: > 3.0")).toBeNull();
    expect(middleBandFor("high", 2.4, "0.0 - 1.0")).toBeNull();
  });
  it("the wait screen preview uses the band too", () => {
    const [row] = buildPreview([m({ canonicalName: "hs-CRP", rawValue: "2.4", canonicalValue: 2.4, unit: "mg/L", refHigh: 1, flag: "high", printedRangeText: "Low risk: < 1.0 Average risk: 1.0-3.0 High risk: > 3.0" } as Partial<ParameterMatch>)]);
    expect(row.flag).toBe("borderline_high");
    expect(row.band).toBe("Average risk");
  });
});

describe("3 — calculated tests credit the lab", () => {
  it("English text says the lab calculated it", () => {
    const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
    expect(en.results.status_calculated).toMatch(/^Calculated by your lab/);
  });
});

describe("4 — explanation low thinking is benchmark-only", () => {
  it("is gated by a marker and two switches", () => {
    const src = readFileSync(join(root, "supabase/functions/_shared/pipeline.ts"), "utf8");
    expect(src).toMatch(/RMR-BENCH-EXPLAIN-LOW/);
    expect(src).toMatch(/explanation_low_thinking_bench/);
    const mig = readFileSync(join(root, "supabase/migrations/0042_explanation_bench_flags.sql"), "utf8");
    expect(mig).toMatch(/'explanation_low_thinking', false/);
  });
});

describe("5 — the wait screen leads with the headline", () => {
  it("shows a summary line and sorts out-of-range first", () => {
    const src = readFileSync(join(root, "app/(app)/results/[id]/processing.tsx"), "utf8");
    expect(src).toMatch(/processing-preview-summary/);
    expect(src).toMatch(/Number\(isOut\(b\.flag\)\) - Number\(isOut\(a\.flag\)\)/);
  });
});

describe("6 — page of your report", () => {
  it("finds the page a test is printed on", () => {
    const pages = ["Haemoglobin 13.2 g/dL", "SGOT/SGPT 0.64 Ratio", "Testosterone free 5.94 pg/mL"].map(compactForMatch);
    expect(pageOfSource("SGOT/SGPT 0.64 Ratio", pages)).toBe(2);
    expect(pageOfSource("Ferritin 88", pages)).toBeNull();
    expect(pageOfSource("SGOT/SGPT 0.64 Ratio", [pages[1]])).toBeNull(); // one page → no page shown
    expect(pageFromLocation("structured:5;page:3")).toBe(3);
    expect(pageFromLocation("structured:5")).toBeNull();
  });
});

describe("7 — the score explains itself", () => {
  it("says how many need a look and how many are not counted", () => {
    const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
    expect(en.glance.scoreExplainOut).toMatch(/\{out\} need a look/);
    expect(en.glance.scoreNotCounted).toMatch(/not counted/);
  });
});
