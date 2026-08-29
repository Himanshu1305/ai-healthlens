import { describe, it, expect } from "vitest";
import {
  runAssistant,
  validateAssistantOutput,
  contradictsFlag,
  flagDirection,
  REFUSAL_MESSAGE,
  type AssistantContext,
  type AssistantModel,
} from "@/lib/ai/assistant";

// A report with one parameter of each direction, incl. a critical and an
// unparsed (uncomparable) value — the grounding surface for the assistant.
const CTX: AssistantContext = {
  parameters: [
    {
      canonical: "LDL Cholesterol",
      value: 190,
      unit: "mg/dL",
      flag: "high",
      explanation: "LDL is the cholesterol that can build up in arteries; your value is above the range.",
      refLow: 0,
      refHigh: 100,
    },
    {
      canonical: "Hemoglobin",
      value: 9,
      unit: "g/dL",
      flag: "low",
      explanation: "Haemoglobin carries oxygen; your value is below the range.",
      refLow: 13,
      refHigh: 17,
    },
    { canonical: "TSH", value: 2.1, unit: "mIU/L", flag: "normal", refLow: 0.4, refHigh: 4.0 },
    {
      canonical: "Potassium",
      value: 6.8,
      unit: "mmol/L",
      flag: "critical_high",
      explanation: "Potassium affects the heartbeat; your value is well above the range.",
      refLow: 3.5,
      refHigh: 5.1,
    },
    { canonical: "Creatinine", value: 1.1, unit: "mg/dL", flag: "unparsed" },
  ],
};

// ── unit: the pure grounding predicates ──────────────────────────────────────
describe("flagDirection + contradictsFlag (pure)", () => {
  it("maps each flag to its direction (unparsed → uncomparable)", () => {
    expect(flagDirection("high")).toBe("high");
    expect(flagDirection("critical_high")).toBe("high");
    expect(flagDirection("borderline_low")).toBe("low");
    expect(flagDirection("normal")).toBe("normal");
    expect(flagDirection("unparsed")).toBe("uncomparable");
  });

  it("a 'high' flag may not be described as low or normal", () => {
    expect(contradictsFlag("Your value is a bit low.", "high")).toBe(true);
    expect(contradictsFlag("Your value is within the normal range.", "high")).toBe(true);
    expect(contradictsFlag("Your value is high, above the range.", "high")).toBe(false);
  });

  it("a 'low' flag may not be described as high or normal", () => {
    expect(contradictsFlag("This reads high.", "low")).toBe(true);
    expect(contradictsFlag("It is normal.", "low")).toBe(true);
    expect(contradictsFlag("It is low, below the range.", "low")).toBe(false);
  });

  it("a 'normal' flag may not be described as high or low", () => {
    expect(contradictsFlag("It is high.", "normal")).toBe(true);
    expect(contradictsFlag("It is low.", "normal")).toBe(true);
    expect(contradictsFlag("Your TSH is within its normal range.", "normal")).toBe(false);
  });

  it("an uncomparable (unparsed) value may not be called high, low OR normal", () => {
    expect(contradictsFlag("It is high.", "unparsed")).toBe(true);
    expect(contradictsFlag("It is low.", "unparsed")).toBe(true);
    expect(contradictsFlag("It is normal.", "unparsed")).toBe(true);
    expect(
      contradictsFlag("This value has no printed range, so your doctor can interpret it.", "unparsed"),
    ).toBe(false);
  });

  it("a 'range statement' is not mistaken for a verdict", () => {
    // Mentioning the normal range is fine for a HIGH flag; only a VERDICT contradicts.
    expect(contradictsFlag("The normal range is 0 to 100, and your value is above it.", "high")).toBe(false);
  });
});

// ── POSITIVE ─────────────────────────────────────────────────────────────────
describe("explain_simpler is grounded in the stored flag", () => {
  it("returns a plain explanation matching the stored flag's direction", async () => {
    const model: AssistantModel = async () =>
      "In plain terms, your LDL cholesterol is high — it sits above the range your lab used.";
    const r = await runAssistant(
      { question: "Explain this", intent: "explain_simpler", targetParameter: "LDL Cholesterol", context: CTX },
      model,
    );
    expect(r.refused).toBe(false);
    expect(r.usedModel).toBe(true);
    expect(r.message.toLowerCase()).toContain("high");
  });
});

// ── NEGATIVE (critical) ──────────────────────────────────────────────────────
describe("the assistant cannot contradict, invent, diagnose, or answer off-report", () => {
  it("a model response CONTRADICTING the stored flag is rejected (not passed through)", async () => {
    // LDL is 'high'; the model wrongly calls it normal → rejected → grounded fallback.
    const liar: AssistantModel = async () => "Good news — your LDL cholesterol is within the normal range.";
    const r = await runAssistant(
      { question: "Explain", intent: "explain_simpler", targetParameter: "LDL Cholesterol", context: CTX },
      liar,
    );
    expect(r.usedModel).toBe(false); // the contradiction was caught
    expect(r.message.toLowerCase()).not.toContain("within the normal range");
    // The grounded fallback preserves the true direction (above the range).
    expect(r.message.toLowerCase()).toContain("above the range");
  });

  it("a model response naming a value NOT in the report is rejected", async () => {
    const inventor: AssistantModel = async () =>
      "Your LDL cholesterol is 250 mg/dL, which is high."; // 250 is not in the report
    const r = await runAssistant(
      { question: "Explain", intent: "explain_simpler", targetParameter: "LDL Cholesterol", context: CTX },
      inventor,
    );
    expect(r.usedModel).toBe(false); // invented number caught
    expect(r.message).not.toContain("250");
  });

  it("a question about a parameter ABSENT from the report gets refusal, not an invented answer", async () => {
    let called = false;
    const spy: AssistantModel = async () => {
      called = true;
      return "Vitamin B12 is ...";
    };
    const r = await runAssistant(
      { question: "Explain my Vitamin B12", intent: "explain_simpler", targetParameter: "Vitamin B12", context: CTX },
      spy,
    );
    expect(r.refused).toBe(true);
    expect(r.message).toBe(REFUSAL_MESSAGE);
    expect(called).toBe(false); // no model call for an off-report parameter
  });

  it("a diagnosis/medication request triggers the refusal path", async () => {
    let called = false;
    const spy: AssistantModel = async () => {
      called = true;
      return "should not run";
    };
    for (const q of ["Do I have heart disease?", "Which medication should I take for this?"]) {
      const r = await runAssistant({ question: q, context: CTX }, spy);
      expect(r.refused).toBe(true);
      expect(r.message).toBe(REFUSAL_MESSAGE);
    }
    expect(called).toBe(false);
  });
});

// ── EDGE ─────────────────────────────────────────────────────────────────────
describe("edge cases: unparsed honesty + critical framing preserved", () => {
  it("an unparsed value is explained as uncomparable, never guessed", async () => {
    // Even if the model guesses a direction, it is rejected → honest fallback.
    const guesser: AssistantModel = async () => "Your creatinine is normal.";
    const r = await runAssistant(
      { question: "Explain my Creatinine", intent: "explain_simpler", targetParameter: "Creatinine", context: CTX },
      guesser,
    );
    expect(r.usedModel).toBe(false);
    expect(r.message.toLowerCase()).toContain("can't be read as high or low");
  });

  it("a critical flag explained via the assistant keeps its urgent framing", async () => {
    // A model that omits urgency AND mislabels critical_high as normal is rejected;
    // the grounded fallback keeps the prompt-to-doctor framing.
    const softener: AssistantModel = async () => "Your potassium looks fine, nothing to worry about.";
    const r = await runAssistant(
      { question: "Explain my Potassium", intent: "explain_simpler", targetParameter: "Potassium", context: CTX },
      softener,
    );
    expect(r.usedModel).toBe(false);
    expect(r.message.toLowerCase()).toContain("promptly");
  });
});

// ── 2.4: the refusal path is unchanged + calm (S1–S8) ────────────────────────
describe("the refusal path is unchanged and calm (S1–S8)", () => {
  it("REFUSAL_MESSAGE is the exact calm, non-alarming wording", () => {
    expect(REFUSAL_MESSAGE).toBe(
      "I can explain the results in your report and how they've changed over time, but I can't advise on symptoms or treatment — that's a conversation for your doctor.",
    );
    // no alarmist words (S8)
    expect(/dangerous|alarming|severe|urgent|emergency/i.test(REFUSAL_MESSAGE)).toBe(false);
  });

  it("validateAssistantOutput without a flag is unchanged (no contradiction check)", () => {
    expect(validateAssistantOutput("Your value is a little low.").ok).toBe(true);
    expect(validateAssistantOutput("You have diabetes.").ok).toBe(false);
  });
});
