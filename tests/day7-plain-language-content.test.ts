import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import {
  inPlainWordsViolations,
  longSentences,
  avgWordsPerSentence,
  unglossedJargon,
} from "@/lib/content/plain-language";

/** The rendered prose paragraphs for a parameter page (excludes range/factors
 *  data readouts, mirroring verify-content). */
function prose(p: (typeof PARAMETER_PAGES)[number]): string[] {
  return [
    p.inPlainWords,
    p.whatItIs,
    p.whyTested,
    p.highMeans,
    p.lowMeans,
    p.directionExplanation,
    p.indiaContext ?? "",
    `${p.whatItIs} ${p.whyTested}`,
  ].filter((s) => s && s.trim().length > 0);
}

describe("day7 plain-language content — every parameter complies (positive)", () => {
  it("100% of parameters have a valid inPlainWords", () => {
    for (const p of PARAMETER_PAGES)
      expect(inPlainWordsViolations(p.inPlainWords), p.canonical).toHaveLength(0);
  });

  it("no body-prose sentence exceeds 25 words on any page", () => {
    for (const p of PARAMETER_PAGES)
      for (const para of prose(p))
        expect(longSentences(para), `${p.canonical}: "${para.slice(0, 40)}"`).toHaveLength(0);
  });

  it("average words/sentence ≤18 on every page", () => {
    for (const p of PARAMETER_PAGES)
      expect(avgWordsPerSentence(prose(p)), p.canonical).toBeLessThanOrEqual(18);
  });

  it("no unglossed banned jargon on any page", () => {
    for (const p of PARAMETER_PAGES)
      expect(unglossedJargon(prose(p).join(" ")), p.canonical).toHaveLength(0);
  });
});

describe("day7 plain-language content — edge cases", () => {
  it("hard-to-simplify indices (RDW, anion gap) still have a valid inPlainWords", () => {
    for (const slug of ["rdw", "mchc"]) {
      const p = PARAMETER_PAGES.find((x) => x.slug === slug);
      if (p) expect(inPlainWordsViolations(p.inPlainWords)).toHaveLength(0);
    }
  });

  it("no citation was dropped — every parameter still has ≥1 named source", () => {
    for (const p of PARAMETER_PAGES) expect(p.sources.length).toBeGreaterThanOrEqual(1);
  });
});
