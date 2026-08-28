import { describe, it, expect, vi } from "vitest";
import { validateAnalysisV2 } from "@/lib/ai/validate";
import { analyzeReport, type CallModel } from "@/lib/ai/index";
import { directionFor } from "@/content/parameters/directions";
import type { ParameterMatch, Flag } from "@/lib/types";
import type { SanitizeInput } from "@/lib/pipeline/pii-strip";

const CTX: SanitizeInput = { reportType: "blood", sex: "male", yearOfBirth: 1990, referenceYear: 2026 };

function v2(names: string[], urgent: boolean, over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    summary: "Your results look calm. A few points are worth a chat with your doctor.",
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
    questionGroups: [
      { group: "about_this_result", questions: ["What do these results mean for me?"] },
    ],
    ...over,
  });
}

function input(names: string[], urgent = false, providedQuestions = ["What do these results mean for me?"]) {
  return {
    expectedNames: names,
    expectUrgent: urgent,
    flagByName: Object.fromEntries(names.map((n) => [n, "normal"])),
    directionByName: Object.fromEntries(names.map((n) => [n, directionFor(n)])),
    providedQuestions,
  };
}

describe("analysis-v2 validator — positive", () => {
  it("valid v2 output passes: inPlainWords + direction + grouped questions", () => {
    const r = validateAnalysisV2(v2(["Hemoglobin"], false), input(["Hemoglobin"]));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.output.parameters[0].inPlainWords).toBeTruthy();
      expect(r.output.parameters[0].direction).toBe("balance");
      expect(r.output.questionGroups?.length).toBeGreaterThan(0);
    }
  });
});

describe("analysis-v2 validator — negative", () => {
  it("a >25-word sentence is rejected (triggers the retry path)", () => {
    const long =
      "Your value is here and this sentence keeps going on and on with far too many words stacked together well beyond the twenty five word ceiling that the standard sets.";
    const r = validateAnalysisV2(
      v2(["Hemoglobin"], false, {
        parameters: [
          {
            canonicalName: "Hemoglobin",
            inPlainWords: "This measures oxygen carrying in your blood.",
            whatItMeasures: "It reflects your blood.",
            whatYourValueMeans: long,
            direction: "balance",
            lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          },
        ],
      }),
      input(["Hemoglobin"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("sentence_too_long");
  });

  it("a drug name in a question fails validation", () => {
    const r = validateAnalysisV2(
      v2(["Hemoglobin"], false, {
        questionGroups: [{ group: "what_to_do_next", questions: ["Should I start metformin?"] }],
      }),
      input(["Hemoglobin"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("banned_question");
  });

  it("a direction that contradicts the input fails", () => {
    const r = validateAnalysisV2(
      v2(["Hemoglobin"], false, {
        parameters: [
          {
            canonicalName: "Hemoglobin",
            inPlainWords: "This measures oxygen carrying in your blood.",
            whatItMeasures: "It reflects your blood.",
            whatYourValueMeans: "Your value is in a fair band.",
            direction: "higher_is_better", // Hemoglobin is balance
            lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          },
        ],
      }),
      input(["Hemoglobin"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/direction_mismatch/);
  });

  it("an invented parameter fails", () => {
    const r = validateAnalysisV2(v2(["MadeUp"], false), input(["Hemoglobin"]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/invented_parameter/);
  });

  it("a question inventing a number not in the provided set fails", () => {
    const r = validateAnalysisV2(
      v2(["Hemoglobin"], false, {
        questionGroups: [
          { group: "about_this_result", questions: ["My level is 999 — what does that mean?"] },
        ],
      }),
      input(["Hemoglobin"], false, ["What do these results mean for me?"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("invented_number");
  });

  it("inPlainWords with a digit is rejected", () => {
    const r = validateAnalysisV2(
      v2(["Hemoglobin"], false, {
        parameters: [
          {
            canonicalName: "Hemoglobin",
            inPlainWords: "This carries oxygen and a normal level is about 14.",
            whatItMeasures: "It reflects your blood.",
            whatYourValueMeans: "Your value is fair.",
            direction: "balance",
            lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          },
        ],
      }),
      input(["Hemoglobin"]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/plain_words_invalid/);
  });

  it("urgentCare false while a critical flag exists still fails (unchanged rule)", () => {
    const r = validateAnalysisV2(v2(["Potassium"], false), input(["Potassium"], true));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("urgent_mismatch");
  });
});

// --- Through analyzeReport: 6 flagged values → more than 3 questions. ---------
function match(canonicalName: string, flag: Flag, value: number, refLow: number, refHigh: number): ParameterMatch {
  return {
    rawName: canonicalName,
    rawValue: String(value),
    unit: "mg/dL",
    printedRangeLow: refLow,
    printedRangeHigh: refHigh,
    confidence: 0.9,
    sourceLocation: "t",
    qualityFlags: [],
    parameterId: "p-" + canonicalName,
    canonicalName,
    category: null,
    canonicalUnit: "mg/dL",
    conversionFactor: null,
    canonicalValue: value,
    refLow,
    refHigh,
    criticalLow: null,
    criticalHigh: null,
    refSource: "printed_range",
    flag,
    matchMethod: "exact",
  };
}

/** A model that echoes the provided questions back (rephrase-only, numbers kept). */
const echoModel: CallModel = vi.fn(async (_system, user) => {
  const names = (user.match(/^\d+\.\s([^:]+):/gm) ?? []).map((l: string) =>
    l.replace(/^\d+\.\s/, "").replace(/:$/, "").trim(),
  );
  // Only the questions under "Ready-made grouped questions" — the v3 prompt also
  // emits stand-out / read-together lines with a "  - " prefix, which are NOT
  // questions and must not be echoed back as such.
  const qSection = user.slice(user.indexOf("Ready-made grouped questions"));
  const provided = (qSection.match(/^ {2}- (.+)$/gm) ?? []).map((l: string) =>
    l.replace(/^ {2}- /, ""),
  );
  const text = JSON.stringify({
    summary: "Here is a calm summary of your results.",
    // analysis v3: the warm rephrased opening. No numbers → always within the
    // allowed set; no condition named → passes the T2 line.
    reportSummary: "Here is a warm reading of your report, in plain words.",
    urgentCare: false,
    parameters: names.map((n: string) => ({
      canonicalName: n,
      inPlainWords: "This measures something simple in your blood.",
      whatItMeasures: "It reflects your blood.",
      whatYourValueMeans: "Your value is outside the range.",
      direction: directionFor(n),
      lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
    })),
    overallLifestyle: { diet: [], exercise: [], sleep: [] },
    questionGroups: [{ group: "about_this_result", questions: provided }],
  });
  return { text, tokensIn: 10, tokensOut: 10 };
});

describe("analysis-v2 — through analyzeReport", () => {
  it("a report with 6 flagged values produces more than three questions", async () => {
    const matches: ParameterMatch[] = [
      match("LDL Cholesterol", "high", 190, 0, 130),
      match("Triglycerides", "high", 250, 0, 150),
      match("HDL Cholesterol", "low", 30, 40, 60),
      match("Fasting Glucose", "high", 140, 70, 100),
      match("HbA1c", "high", 8, 4, 5.6),
      match("Creatinine", "high", 2, 0.7, 1.2),
    ];
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel: echoModel });
    const total = (res.output.questionGroups ?? []).flatMap((g) => g.questions).length;
    expect(total).toBeGreaterThan(3);
    expect(res.promptVersion).toBe("v3");
  });

  it("an all-normal report yields a calm, short output with few questions", async () => {
    const matches: ParameterMatch[] = [match("Hemoglobin", "normal", 14, 13, 17)];
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel: echoModel });
    const total = (res.output.questionGroups ?? []).flatMap((g) => g.questions).length;
    expect(total).toBeLessThanOrEqual(2);
    expect(res.output.urgentCare).toBe(false);
  });
});
