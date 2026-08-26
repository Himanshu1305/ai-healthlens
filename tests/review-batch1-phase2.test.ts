import { describe, it, expect } from "vitest";
import { getParameterPage } from "@/content/parameters/data";
import { questionViolations } from "@/lib/content/plain-language";
import type { QuestionGroupKey } from "@/lib/types";

/**
 * Review Batch 1 — Phase 2 (tone fixes). platelet-count and hematocrit-pcv were
 * warmed up: an opening acknowledgment, a lived-experience grounding line, and
 * expanded grouped doctor questions. hematocrit-pcv's plain-words line swaps the
 * abstract "percentage" for a jar/almonds analogy and gains the ICMR 2017 anaemia
 * context.
 */

const platelet = getParameterPage("platelet-count")!;
const hct = getParameterPage("hematocrit-pcv")!;

function allQuestions(p: typeof platelet): string[] {
  return p.questionGroups.flatMap((g) => g.questions);
}
function groupByKey(p: typeof platelet, key: QuestionGroupKey) {
  return p.questionGroups.find((g) => g.group === key);
}

describe("Phase 2 — positive", () => {
  it("both pages exist", () => {
    expect(platelet).not.toBeNull();
    expect(hct).not.toBeNull();
  });

  it("platelet-count has at least 4 doctor questions", () => {
    expect(allQuestions(platelet).length).toBeGreaterThanOrEqual(4);
  });

  it("both pages carry a warm opening acknowledgment (openingNote)", () => {
    expect(platelet.openingNote && platelet.openingNote.trim().length).toBeTruthy();
    expect(hct.openingNote && hct.openingNote.trim().length).toBeTruthy();
  });

  it("hematocrit-pcv inPlainWords has no digit and no 'percentage'", () => {
    expect(/\d/.test(hct.inPlainWords)).toBe(false);
    expect(hct.inPlainWords.toLowerCase()).not.toContain("percentage");
  });

  it("the jar/almonds analogy is present in hematocrit-pcv inPlainWords", () => {
    const w = hct.inPlainWords.toLowerCase();
    expect(w).toContain("jar");
    expect(w).toContain("almonds");
  });

  it("the ICMR 2017 anaemia citation is present in hematocrit-pcv content", () => {
    const content = [
      hct.indiaContext ?? "",
      hct.whatItIs,
      hct.lowMeans,
      hct.openingNote ?? "",
    ]
      .join(" ")
      .toLowerCase();
    expect(content).toContain("icmr");
    expect(content).toContain("2017");
    expect(content).toContain("anaemia");
  });

  it("platelet-count grounds low platelets in lived experience (bruising / slow-healing)", () => {
    const low = platelet.lowMeans.toLowerCase();
    expect(low).toContain("bruise");
    expect(/slow|bleed/.test(low)).toBe(true);
  });
});

describe("Phase 2 — negative", () => {
  it("platelet-count does NOT have fewer than 4 questions (minimum enforced)", () => {
    expect(allQuestions(platelet).length).not.toBeLessThan(4);
  });

  it("hematocrit-pcv inPlainWords does not contain the word 'percentage'", () => {
    expect(hct.inPlainWords.toLowerCase().includes("percentage")).toBe(false);
  });
});

describe("Phase 2 — edge", () => {
  it("each named doctor-question group is present and non-empty on both pages", () => {
    for (const p of [platelet, hct]) {
      for (const key of ["about_this_result", "what_to_do_next", "about_retesting"] as QuestionGroupKey[]) {
        const g = groupByKey(p, key);
        expect(g, `${p.slug} ${key}`).toBeDefined();
        expect(g!.questions.length, `${p.slug} ${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("no question contains a drug name or diagnostic (self-diagnosis) claim", () => {
    for (const p of [platelet, hct]) {
      for (const q of allQuestions(p)) {
        expect(questionViolations(q), `${p.slug}: "${q}"`).toEqual([]);
      }
    }
  });

  it("every question names a specific value or situation (not a bare generic ask)", () => {
    // A specific question references a number, a %, a named condition/situation,
    // or a concrete action — never just "my result" with no anchor.
    const anchored = /\d|%|dengue|anaemia|iron|bruis|dehydrat|hydrated|infection|tired|retest|repeat|recheck/i;
    for (const p of [platelet, hct]) {
      for (const q of allQuestions(p)) {
        expect(anchored.test(q), `${p.slug}: "${q}"`).toBe(true);
      }
    }
  });
});
