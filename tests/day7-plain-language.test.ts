import { describe, it, expect } from "vitest";
import {
  splitSentences,
  wordCount,
  longSentences,
  avgWordsPerSentence,
  paragraphSentenceCount,
  unglossedJargon,
  inPlainWordsViolations,
  questionViolations,
  MAX_SENTENCE_WORDS,
} from "@/lib/content/plain-language";

describe("day7 plain-language — sentence splitting (positive)", () => {
  it("splits on terminators", () => {
    expect(splitSentences("Hemoglobin carries oxygen. It is a protein.")).toHaveLength(2);
  });
  it("counts words in a fragment", () => {
    expect(wordCount("one two three")).toBe(3);
  });
  it("does NOT split on decimals or common abbreviations", () => {
    expect(splitSentences("A typical value is 13.5 g/dL in adults.")).toHaveLength(1);
    expect(splitSentences("Foods e.g. spinach help. Meat too.")).toHaveLength(2);
  });
});

describe("day7 plain-language — long sentences (negative)", () => {
  it("flags a sentence over 25 words", () => {
    const long =
      "This is a deliberately very long sentence that keeps going and going with many many extra words added on purpose so that it clearly exceeds the twenty five word ceiling by a wide margin.";
    expect(longSentences(long).length).toBe(1);
  });
  it("passes a short sentence", () => {
    expect(longSentences("Blood sugar is your body's main fuel.")).toHaveLength(0);
  });
  it("respects the configured ceiling constant", () => {
    const words = Array.from({ length: MAX_SENTENCE_WORDS + 1 }, () => "word").join(" ") + ".";
    expect(longSentences(words)).toHaveLength(1);
  });
});

describe("day7 plain-language — averages & paragraphs (edge)", () => {
  it("empty text averages to 0 (no divide by zero)", () => {
    expect(avgWordsPerSentence([])).toBe(0);
    expect(avgWordsPerSentence(["", "   "])).toBe(0);
  });
  it("counts sentences per paragraph", () => {
    expect(paragraphSentenceCount("One. Two. Three. Four. Five.")).toBe(5);
  });
});

describe("day7 plain-language — jargon gloss (positive/negative)", () => {
  it("flags unglossed jargon", () => {
    expect(unglossedJargon("This reflects renal filtration capacity.")).toContain("renal");
  });
  it("allows jargon with an adjacent gloss", () => {
    expect(unglossedJargon("This measures how well your kidneys (renal system) filter.")).toHaveLength(0);
    expect(unglossedJargon("swelling (oedema) can occur")).toHaveLength(0);
  });
  it("allows clean plain text", () => {
    expect(unglossedJargon("Your kidneys filter waste from the blood.")).toHaveLength(0);
  });
});

describe("day7 plain-language — inPlainWords constraints (positive/negative/edge)", () => {
  it("accepts a clean plain sentence", () => {
    expect(
      inPlainWordsViolations("Haemoglobin is what carries oxygen from your lungs around your body."),
    ).toHaveLength(0);
  });
  it("rejects digits and parentheses", () => {
    expect(inPlainWordsViolations("Sugar level is 100 in blood")).toContain("contains a digit");
    expect(inPlainWordsViolations("Blood sugar (glucose) fuels you")).toContain(
      "contains parentheses",
    );
  });
  it("rejects empty and over-long", () => {
    expect(inPlainWordsViolations("")).toContain("empty");
    const longWords = Array.from({ length: 25 }, () => "word").join(" ");
    expect(inPlainWordsViolations(longWords).some((v) => v.includes("over"))).toBe(true);
  });
});

describe("day7 plain-language — question safety (negative)", () => {
  it("flags a drug name", () => {
    expect(questionViolations("Should I start metformin for my sugar?")).toContain("names a drug");
  });
  it("flags a dosage", () => {
    expect(questionViolations("Is 5000 IU of vitamin D right for me?")).toContain(
      "contains a dosage",
    );
  });
  it("flags self-diagnosis phrasing", () => {
    expect(questionViolations("Do I have diabetes?")).toContain("self-diagnosis phrasing");
  });
  it("passes a specific, safe question", () => {
    expect(
      questionViolations("My HbA1c is 6.6% — what does this mean for me, and what happens next?"),
    ).toHaveLength(0);
  });
  it("does not flag the analyte name insulin", () => {
    expect(questionViolations("What does my Fasting Insulin result mean?")).toHaveLength(0);
  });
});
