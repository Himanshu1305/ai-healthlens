import { describe, it, expect, vi } from "vitest";
import { buildUserPrompt } from "@/prompts/analysis-v1";
import { validateAnalysis, scanBannedPatterns } from "@/lib/ai/validate";
import { directionFor } from "@/content/parameters/directions";
import {
  analyzeReport,
  AnalysisFailedError,
  estimateCost,
  type CallModel,
} from "@/lib/ai/index";
import type { ParameterMatch, Flag } from "@/lib/types";
import type { SanitizeInput } from "@/lib/pipeline/pii-strip";

const CTX: SanitizeInput = { reportType: "blood", sex: "male", yearOfBirth: 1990, referenceYear: 2026 };

function match(
  canonicalName: string,
  flag: Flag,
  o: Partial<ParameterMatch> & { value?: number } = {},
): ParameterMatch {
  const value = o.value ?? 1;
  return {
    rawName: o.rawName ?? canonicalName,
    rawValue: o.rawValue ?? String(value),
    unit: o.unit ?? "g/dL",
    printedRangeLow: o.refLow ?? 0,
    printedRangeHigh: o.refHigh ?? 100,
    confidence: 0.9,
    sourceLocation: "t",
    qualityFlags: [],
    parameterId: "p-" + canonicalName,
    canonicalName,
    category: null,
    canonicalUnit: o.canonicalUnit ?? "g/dL",
    conversionFactor: null,
    canonicalValue: value,
    refLow: o.refLow ?? 0,
    refHigh: o.refHigh ?? 100,
    criticalLow: o.criticalLow ?? null,
    criticalHigh: o.criticalHigh ?? null,
    refSource: "printed_range",
    flag,
    matchMethod: "exact",
  };
}

// Day 7: v2-shaped model output — inPlainWords + echoed direction per parameter,
// and grouped questions (no numbers, so the rephrase-only rule holds trivially).
function validResponse(names: string[], urgent: boolean, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    summary: "Your results look mostly reassuring. A couple are worth a calm chat with your doctor.",
    // analysis v3: the warm rephrased opening (no numbers → within the allowed set).
    reportSummary: "Here is a calm reading of your report, in plain words.",
    urgentCare: urgent,
    parameters: names.map((n) => ({
      canonicalName: n,
      inPlainWords: "This is a simple measure of something in your blood.",
      whatItMeasures: "It reflects something measured in your blood.",
      whatYourValueMeans: "Your value sits in a reasonable band given the printed range.",
      direction: directionFor(n),
      lifestyle: { diet: ["balanced meals"], exercise: ["daily walk"], sleep: ["7-8 hours"], other: [] },
    })),
    overallLifestyle: { diet: ["more vegetables"], exercise: ["30 minutes"], sleep: ["a consistent schedule"] },
    questionGroups: [
      { group: "about_this_result", questions: ["What do these results mean for me specifically?"] },
      { group: "what_to_do_next", questions: ["Is there anything you would suggest I change?"] },
    ],
    ...extra,
  });
}

const modelReturning = (text: string): CallModel =>
  vi.fn(async () => ({ text, tokensIn: 120, tokensOut: 60 }));

describe("buildUserPrompt — region context", () => {
  it("Indian region includes India-specific dietary context", () => {
    const p = buildUserPrompt({ ageRange: "26-35", sex: "male", knownConditions: [], region: "IN", parameters: [] });
    expect(p).toMatch(/dal|sabzi|roti/i);
    expect(p).toContain("26-35");
  });
  it("global region includes Mediterranean context", () => {
    const p = buildUserPrompt({ ageRange: "26-35", sex: "female", knownConditions: [], region: "GLOBAL", parameters: [] });
    expect(p).toMatch(/Mediterranean/i);
  });
});

describe("validateAnalysis — positive", () => {
  it("valid response passes validation", () => {
    const r = validateAnalysis(validResponse(["Hemoglobin"], false), ["Hemoglobin"], false, { Hemoglobin: "normal" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.output.parameters[0].canonicalName).toBe("Hemoglobin");
      expect(r.output.parameters[0].flagContext).toBe("normal");
    }
  });
  it("urgentCare true accepted when expected urgent", () => {
    const r = validateAnalysis(validResponse(["Potassium"], true), ["Potassium"], true, {});
    expect(r.ok).toBe(true);
  });
  it("extra unknown fields are ignored gracefully", () => {
    const r = validateAnalysis(
      validResponse(["Hemoglobin"], false, { somethingExtra: 42, another: { nested: true } }),
      ["Hemoglobin"],
      false,
    );
    expect(r.ok).toBe(true);
  });
});

describe("validateAnalysis — negative", () => {
  it("invented parameter name fails validation", () => {
    const r = validateAnalysis(validResponse(["MadeUpMarker"], false), ["Hemoglobin"], false);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/invented_parameter/);
  });
  it('"you have diabetes" fails banned-pattern scan', () => {
    expect(scanBannedPatterns("Based on this, you have diabetes.")).toBe("diagnosis");
    const bad = validResponse(["Hemoglobin"], false, {
      summary: "Based on these numbers, you have diabetes and should worry.",
    });
    const r = validateAnalysis(bad, ["Hemoglobin"], false);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("banned_diagnosis");
  });
  it('"take metformin 500mg" fails dosage scan', () => {
    expect(scanBannedPatterns("You should take metformin 500mg daily.")).toBe("dosage");
  });
  it("urgentCare false but a critical parameter present fails", () => {
    const r = validateAnalysis(validResponse(["Potassium"], false), ["Potassium"], true, {});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("urgent_mismatch");
  });
});

describe("analyzeReport — model orchestration", () => {
  it("returns a valid, name-matched analysis (all params echoed)", async () => {
    const matches = [match("Hemoglobin", "normal", { value: 14, refLow: 13, refHigh: 17 }), match("TSH", "normal", { rawName: "TSH", value: 3, refLow: 0.3, refHigh: 4 })];
    const callModel = modelReturning(validResponse(["Hemoglobin", "TSH"], false));
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel });
    expect(res.output.parameters.map((p) => p.canonicalName).sort()).toEqual(["Hemoglobin", "TSH"]);
    expect(res.output.urgentCare).toBe(false);
    expect(res.meta.model_used).toBe("gemini-flash");
    expect(res.meta.cost_usd).toBeGreaterThan(0);
    expect(res.promptVersion).toBe("v3");
  });

  it("urgentCare true when a critical_high parameter is present", async () => {
    const matches = [match("Potassium", "critical_high", { rawName: "Potassium", value: 7, refLow: 3.5, refHigh: 5, criticalHigh: 6, canonicalUnit: "mEq/L" })];
    const callModel = modelReturning(validResponse(["Potassium"], true));
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel });
    expect(res.output.urgentCare).toBe(true);
  });

  it("urgentCare false when all parameters are normal/borderline", async () => {
    const matches = [match("Hemoglobin", "normal", { value: 14, refLow: 13, refHigh: 17 }), match("LDL Cholesterol", "borderline_high", { rawName: "LDL Cholesterol", value: 135, refLow: 0, refHigh: 130 })];
    const callModel = modelReturning(validResponse(["Hemoglobin", "LDL Cholesterol"], false));
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel });
    expect(res.output.urgentCare).toBe(false);
  });

  it("invalid JSON triggers one retry then marks failed", async () => {
    const callModel = modelReturning("this is not json at all");
    const matches = [match("Hemoglobin", "normal", { value: 14, refLow: 13, refHigh: 17 })];
    await expect(analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel })).rejects.toBeInstanceOf(AnalysisFailedError);
    // once + one corrective retry
    expect(callModel).toHaveBeenCalledTimes(2);
  });
});

describe("analyzeReport — edges", () => {
  it("empty parameters list returns a valid summary-only response", async () => {
    const callModel = modelReturning(validResponse([], false));
    const res = await analyzeReport([], CTX, 0.9, "GLOBAL", { callModel });
    expect(res.output.parameters).toEqual([]);
    expect(res.output.summary).toBeTruthy();
  });

  it("single parameter report → one parameter entry", async () => {
    const callModel = modelReturning(validResponse(["Creatinine"], false));
    const res = await analyzeReport([match("Creatinine", "normal", { rawName: "Creatinine", value: 0.9, refLow: 0.7, refHigh: 1.2, canonicalUnit: "mg/dL" })], CTX, 0.9, "GLOBAL", { callModel });
    expect(res.output.parameters).toHaveLength(1);
  });

  it("very long conditions list is truncated to the allowlist safely", async () => {
    const junk = Array.from({ length: 40 }, (_, i) => `secret-condition-${i}-John-Doe`);
    let captured = "";
    const callModel: CallModel = vi.fn(async (_s, u) => {
      captured = u;
      return { text: validResponse(["Hemoglobin"], false), tokensIn: 1, tokensOut: 1 };
    });
    const ctx: SanitizeInput = { ...CTX, knownConditions: [...junk, "diabetes"] };
    const res = await analyzeReport([match("Hemoglobin", "normal", { value: 14, refLow: 13, refHigh: 17 })], ctx, 0.9, "GLOBAL", { callModel });
    expect(res.output.parameters).toHaveLength(1);
    expect(captured).toContain("diabetes");
    expect(captured).not.toMatch(/secret-condition|John-Doe/);
  });
});

describe("estimateCost", () => {
  it("flash is cheaper than pro for the same tokens", () => {
    expect(estimateCost("gemini-flash", 1000, 1000)).toBeLessThan(estimateCost("gemini-pro", 1000, 1000));
  });
});
