/**
 * tests/synthesis-downstream.test.ts — Phase 8 downstream sweep.
 *
 * 8.1 the doctor PDF carries the report summary.
 * 8.2 the question engine and the synthesis do not DUPLICATE: Part B is a
 *     declarative STATEMENT ("doctors read X together"), the question engine
 *     turns the same pairing into an interrogative QUESTION to ask. They own
 *     different surfaces (understanding vs asking) and are never identical text.
 */
import { describe, it, expect } from "vitest";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";

const LIPID: DoctorSummaryParamInput[] = [
  { canonical: "Triglycerides", value: 220, unit: "mg/dL", refLow: 0, refHigh: 150, hasRange: true, flag: "high" },
  { canonical: "HDL Cholesterol", value: 32, unit: "mg/dL", refLow: 40, refHigh: 60, hasRange: true, flag: "low" },
];

describe("8.1 — doctor PDF carries the report summary", () => {
  it("buildDoctorSummaryData attaches the deterministic summary", () => {
    const data = buildDoctorSummaryData({
      params: LIPID,
      priorParams: [],
      questionGroups: [],
      reportDate: "2026-08-01",
      uploadDate: "2026-08-02",
      labName: "TestLab",
      personName: null,
      generatedOn: "2026-08-28",
    });
    expect(data.summary.hasContent).toBe(true);
    expect(data.summary.partB.length).toBeGreaterThan(0);
  });

  it("the rendered PDF HTML contains the reading + a cited Part B statement", () => {
    const data = buildDoctorSummaryData({
      params: LIPID,
      priorParams: [],
      questionGroups: [],
      reportDate: "2026-08-01",
      uploadDate: "2026-08-02",
      labName: "TestLab",
      personName: null,
      generatedOn: "2026-08-28",
    });
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Reading of your report");
    expect(html).toContain("What stands out");
    expect(html).toContain("[NCEP ATP III]");
  });
});

describe("8.2 — synthesis and questions do not duplicate", () => {
  const synth: SynthParam[] = LIPID.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.refLow,
    refHigh: p.refHigh,
  }));
  const engine: EngineParam[] = synth.map((p) => ({ ...p }));

  it("the same pairing yields a STATEMENT in Part B and a QUESTION in the engine", () => {
    const partB = buildSynthesisPartB(synth).find((b) => b.ruleId === "tg-hdl");
    const questions = generateReportQuestions(engine).flatMap((g) => g.questions);
    // Session 3 Task 8: the combination question now describes the pattern in
    // plain language (the rule's groupLabel), never the parameter values.
    const combinationQ = questions.find((q) => /came back flagged together/.test(q) && /(lipid|cholesterol) markers/i.test(q));

    expect(partB).toBeTruthy();
    expect(combinationQ).toBeTruthy();
    // Part B is a declarative statement (no trailing '?'); the question asks.
    expect(partB!.text.trim().endsWith("?")).toBe(false);
    expect(combinationQ!.trim().endsWith("?")).toBe(true);
    // They are never the same string (different surfaces, no literal duplication).
    expect(partB!.text).not.toBe(combinationQ);
  });
});
