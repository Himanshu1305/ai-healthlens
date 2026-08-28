/**
 * tests/synthesis-analysis-prompt.test.ts — analysis prompt v3 (Phase 2).
 *
 * v3 carries v2 forward and adds the Content V2 tone + a rephrased reportSummary
 * the model may only rephrase (same values, same order, no invented number, no
 * inferred condition). These tests pin the prompt tone and the validator.
 */
import { describe, it, expect } from "vitest";
import { validateAnalysisV3 } from "@/lib/ai/validate";
import {
  ANALYSIS_SYSTEM_PROMPT,
  ANALYSIS_PROMPT_VERSION,
  buildUserPrompt,
} from "@/prompts/analysis-v3";
import { directionFor } from "@/content/parameters/directions";

function v3(names: string[], urgent: boolean, over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    summary: "Your results look calm. A few points are worth a chat with your doctor.",
    reportSummary: "Here is a calm reading of your report, in plain words.",
    urgentCare: urgent,
    parameters: names.map((n) => ({
      canonicalName: n,
      inPlainWords: "This measures something simple in your blood.",
      whatItMeasures: "It reflects something in your blood.",
      whatYourValueMeans: "Your value sits in a fair band for the printed range.",
      direction: directionFor(n),
      lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
    })),
    overallLifestyle: { diet: [], exercise: [], sleep: [] },
    questionGroups: [{ group: "about_this_result", questions: ["What do these results mean for me?"] }],
    ...over,
  });
}

function input(names: string[], urgent = false, allowedSummaryNumbers: string[] = []) {
  return {
    expectedNames: names,
    expectUrgent: urgent,
    flagByName: Object.fromEntries(names.map((n) => [n, "normal"])),
    directionByName: Object.fromEntries(names.map((n) => [n, directionFor(n)])),
    providedQuestions: ["What do these results mean for me?"],
    allowedSummaryNumbers,
  };
}

describe("v3 prompt — tone + version", () => {
  it("is version v3", () => {
    expect(ANALYSIS_PROMPT_VERSION).toBe("v3");
  });

  it("carries the Content V2 writing stance", () => {
    expect(ANALYSIS_SYSTEM_PROMPT).toContain("Warmth is not softness");
    expect(ANALYSIS_SYSTEM_PROMPT).toMatch(/don't worry/i);
    expect(ANALYSIS_SYSTEM_PROMPT).toContain("reportSummary");
  });

  it("states the synthesis-is-not-diagnosis line", () => {
    expect(ANALYSIS_SYSTEM_PROMPT).toMatch(/name a condition as an inference/i);
    expect(ANALYSIS_SYSTEM_PROMPT).toMatch(/you may only rephrase/i);
  });

  it("the user prompt carries the WHAT STANDS OUT block", () => {
    const p = buildUserPrompt({
      ageRange: "26-35",
      sex: "male",
      knownConditions: [],
      region: "IN",
      parameters: [],
      providedQuestions: [],
      standOut: ["Your LDL Cholesterol is above your lab's range, at 160 mg/dL."],
      readTogether: [],
      steady: "",
    });
    expect(p).toContain("WHAT STANDS OUT");
    expect(p).toContain("LDL Cholesterol");
  });
});

describe("v3 validator — positive", () => {
  it("valid v3 output includes reportSummary", () => {
    const r = validateAnalysisV3(v3(["Hemoglobin"], false), input(["Hemoglobin"]));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.output.reportSummary).toBeTruthy();
  });
});

describe("v3 validator — negative", () => {
  it("missing reportSummary fails", () => {
    const r = validateAnalysisV3(v3(["Hemoglobin"], false, { reportSummary: "" }), input(["Hemoglobin"]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("missing_reportSummary");
  });

  it("a parameter not in the input set fails (inherited v2 rule)", () => {
    const r = validateAnalysisV3(v3(["MadeUp"], false), input(["Hemoglobin"]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/invented_parameter/);
  });

  it("a reportSummary with a number not in the allowed set fails", () => {
    const r = validateAnalysisV3(
      v3(["Hemoglobin"], false, { reportSummary: "Your Hemoglobin is 999, which stands out." }),
      input(["Hemoglobin"], false, ["14"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("invented_number");
  });

  it("a reportSummary that infers a condition (T2) fails", () => {
    const r = validateAnalysisV3(
      v3(["Hemoglobin"], false, { reportSummary: "These results are consistent with anaemia." }),
      input(["Hemoglobin"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("banned_synthesis");
  });

  it("a reportSummary sentence over 25 words triggers the sentence rule", () => {
    const long =
      "Here is a very long opening that keeps going and going with far too many words stacked together well beyond the twenty five word ceiling the standard clearly sets out.";
    const r = validateAnalysisV3(v3(["Hemoglobin"], false, { reportSummary: long }), input(["Hemoglobin"]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("sentence_too_long");
  });

  it("urgentCare false with a critical flag still fails (unchanged)", () => {
    const r = validateAnalysisV3(v3(["Potassium"], false), input(["Potassium"], true));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("urgent_mismatch");
  });

  it("a per-parameter field that infers a condition also fails", () => {
    const r = validateAnalysisV3(
      v3(["Hemoglobin"], false, {
        parameters: [
          {
            canonicalName: "Hemoglobin",
            inPlainWords: "This carries oxygen in your blood.",
            whatItMeasures: "It reflects your blood.",
            whatYourValueMeans: "This points to anaemia.",
            direction: "balance",
            lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          },
        ],
      }),
      input(["Hemoglobin"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("banned_synthesis");
  });
});

describe("v3 validator — edge", () => {
  it("an all-normal report still validates with a short reportSummary", () => {
    const r = validateAnalysisV3(v3(["Hemoglobin"], false), input(["Hemoglobin"]));
    expect(r.ok).toBe(true);
  });

  it("a single-parameter report validates", () => {
    const r = validateAnalysisV3(v3(["LDL Cholesterol"], false), input(["LDL Cholesterol"]));
    expect(r.ok).toBe(true);
  });
});
