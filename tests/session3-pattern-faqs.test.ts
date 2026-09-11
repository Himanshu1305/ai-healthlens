/**
 * tests/session3-pattern-faqs.test.ts — Session 3 Task 3. Every pattern page's
 * FAQs are patient-perspective: Q1 is "Should I be worried?", questions carry no
 * number or unit, answers are under 50 words, non-prescriptive and pass the T2
 * line.
 */
import { describe, it, expect } from "vitest";
import { PATTERN_PAGES } from "@/content/patterns/data";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const UNIT_OR_NUMBER = /\d|g\/dL|fL|mg\/dL|ng\/mL|mIU|µIU|mmol|IU\/L|\bpg\b|%/;
// Prescriptive imperatives that must never appear in an ANSWER.
const PRESCRIPTIVE = [
  /\byou should take\b/i,
  /\btake (iron|a supplement|supplements|vitamin|medication|medicine)\b/i,
  /\bstop eating\b/i,
  /\bstart taking\b/i,
];
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

describe("Task 3 — patient-perspective FAQs", () => {
  it("every pattern has ≥4 FAQs and Q1 is a 'Should I be worried?' question", () => {
    for (const p of PATTERN_PAGES) {
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      const q1 = p.faqs[0].q;
      expect(q1.toLowerCase(), p.slug).toContain("worried");
      expect(/^(should|is|i|could|what|will)\b/i.test(q1), `${p.slug}: "${q1}"`).toBe(true);
      // The answer normalises (mentions common/usually) and never diagnoses.
      expect(/common|usually|ordinary|not a diagnosis/i.test(p.faqs[0].a), p.slug).toBe(true);
    }
  });

  it("positive: low-hemoglobin-low-mcv Q1 is 'Should I be worried?' and mentions common causes", () => {
    const p = PATTERN_PAGES.find((x) => x.slug === "low-hemoglobin-low-mcv")!;
    expect(p.faqs[0].q.toLowerCase()).toContain("should i be worried");
    expect(p.faqs[0].a.toLowerCase()).toMatch(/common|iron/);
  });

  it("negative: no FAQ question contains a number or a unit", () => {
    for (const p of PATTERN_PAGES) {
      for (const f of p.faqs) {
        expect(UNIT_OR_NUMBER.test(f.q), `${p.slug}: "${f.q}"`).toBe(false);
      }
    }
  });

  it("negative: every answer is under 50 words, non-prescriptive, and passes T2/T3", () => {
    for (const p of PATTERN_PAGES) {
      for (const f of p.faqs) {
        expect(words(f.a), `${p.slug}: "${f.q}" (${words(f.a)} words)`).toBeLessThanOrEqual(50);
        for (const re of PRESCRIPTIVE) expect(re.test(f.a), `${p.slug}: "${f.a}" (${re})`).toBe(false);
        expect(diagnosticInferenceViolations(f.a), `${p.slug}: "${f.a}"`).toHaveLength(0);
        expect(predictionViolations(f.a), `${p.slug}: "${f.a}"`).toHaveLength(0);
        expect(f.a.toLowerCase(), `${p.slug}`).not.toContain("you have");
      }
    }
  });
});
