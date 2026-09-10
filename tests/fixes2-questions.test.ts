/**
 * tests/fixes2-questions.test.ts — FIXES2 Phase 5: fewer, genuinely useful doctor
 * questions.
 *
 * The founder: "Too many questions and too basic. Some questions are simply
 * asking for the explanations." A question the app already answers on the same
 * page wastes consultation time. The engine now:
 *  - removes the explanatory value-specific questions,
 *  - caps the total tightly,
 *  - uses age/sex from the report where clinically citable (never inferred).
 */
import { describe, it, expect } from "vitest";
import {
  generateReportQuestions,
  type EngineParam,
} from "@/lib/questions/generate";
import { questionViolations } from "@/lib/content/plain-language";

const P = (canonical: string, value: number, unit: string, flag: string, refLow: number, refHigh: number): EngineParam => ({
  canonical,
  value,
  unit,
  flag,
  refLow,
  refHigh,
});
const flat = (gs: { questions: string[] }[]) => gs.flatMap((g) => g.questions);

// Banned redundant/explanatory phrasings — the app already explains the value.
const BANNED = [/what does that mean/i, /can you explain/i, /what does (this|the) (value|result|number) mean/i];

describe("FIXES2 Phase 5 — positive", () => {
  it("generates questions for a flagged parameter, within the cap", () => {
    const groups = generateReportQuestions([P("Hemoglobin", 10.5, "g/dL", "low", 12, 15)]);
    const qs = flat(groups);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.length).toBeLessThanOrEqual(6);
  });

  it("uses sex context when available AND citable", () => {
    const qs = flat(
      generateReportQuestions([P("Hemoglobin", 10.5, "g/dL", "low", 12, 15)], { sex: "Female" }),
    );
    const sexQ = qs.find((q) => /woman/.test(q));
    expect(sexQ).toBeTruthy();
    expect(sexQ).not.toMatch(/g\/dL|\d/); // Session 3 Task 8: no number/unit in the question
    expect(sexQ).toMatch(/\[WHO\]/); // carries its citation
  });
});

describe("FIXES2 Phase 5 — negative (critical)", () => {
  it("no question asks what a value means when the page already explains it", () => {
    const qs = flat(
      generateReportQuestions(
        [
          P("Hemoglobin", 10.5, "g/dL", "low", 12, 15),
          P("RBC", 3.5, "million/µL", "low", 3.8, 4.8),
          P("HbA1c", 8, "%", "high", 4, 5.6),
        ],
        { sex: "Female" },
      ),
    );
    for (const q of qs) for (const re of BANNED) expect(q, q).not.toMatch(re);
  });

  it("no question names a medication or a diagnosis", () => {
    const qs = flat(
      generateReportQuestions(
        [P("Fasting Glucose", 160, "mg/dL", "high", 70, 100), P("HbA1c", 8.5, "%", "high", 4, 5.6)],
        { sex: "Male" },
      ),
    );
    for (const q of qs) expect(questionViolations(q), q).toHaveLength(0);
  });

  it("when sex is absent, no question implies it", () => {
    const qs = flat(generateReportQuestions([P("Hemoglobin", 10.5, "g/dL", "low", 12, 15)]));
    for (const q of qs) expect(q).not.toMatch(/\b(man|woman|men|women|male|female)\b/i);
  });

  it("a sex-specific question fires ONLY for a listed, citable parameter", () => {
    // Sodium has no sex-specific published threshold → no sex question even with sex.
    const qs = flat(generateReportQuestions([P("Sodium", 150, "mmol/L", "high", 135, 145)], { sex: "Male" }));
    for (const q of qs) expect(q).not.toMatch(/\bman\b|\bwoman\b/);
  });
});

describe("FIXES2 Phase 5 — edges", () => {
  it("one flagged parameter yields a small set, not a padded one", () => {
    const qs = flat(generateReportQuestions([P("Sodium", 150, "mmol/L", "high", 135, 145)]));
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.length).toBeLessThanOrEqual(4);
  });

  it("an all-normal report asks a calm maintenance question, not none", () => {
    const qs = flat(generateReportQuestions([P("TSH", 2, "mIU/L", "normal", 0.4, 4)]));
    expect(qs.length).toBeGreaterThan(0);
    // and it is not an explanatory "what does this mean" question.
    for (const q of qs) for (const re of BANNED) expect(q).not.toMatch(re);
  });
});
