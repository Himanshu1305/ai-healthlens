import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getPanelPillar, ALL_PANEL_SLUGS } from "@/content/parameters/data";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { questionViolations } from "@/lib/content/plain-language";
import { QUESTION_GROUP_ORDER, type QuestionGroup } from "@/lib/types";

function flat(groups: QuestionGroup[]): string[] {
  return groups.flatMap((g) => g.questions);
}

function assertOrdered(groups: QuestionGroup[]) {
  let last = -1;
  for (const g of groups) {
    const idx = QUESTION_GROUP_ORDER.indexOf(g.group);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeGreaterThanOrEqual(last);
    last = idx;
  }
}

describe("day7 questions — cap removed, grouped, expanded (positive)", () => {
  it("no parameter page is capped at exactly 3; some have more", () => {
    const counts = PARAMETER_PAGES.map((p) => flat(p.questionGroups).length);
    expect(counts.every((c) => c >= 3)).toBe(true);
    expect(counts.some((c) => c > 3)).toBe(true); // cap is gone
  });

  it("every group is non-empty and groups are in canonical order", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.questionGroups.length).toBeGreaterThan(0);
      for (const g of p.questionGroups) expect(g.questions.length).toBeGreaterThan(0);
      assertOrdered(p.questionGroups);
    }
  });

  it("questions are specific — they name the parameter, not generic filler", () => {
    for (const p of PARAMETER_PAGES) {
      const named = flat(p.questionGroups).some((q) => q.includes(p.canonical));
      expect(named, `${p.canonical} has no value-specific question`).toBe(true);
    }
  });
});

describe("day7 questions — safety (negative)", () => {
  it("no question names a drug, dosage, or is self-diagnosis (params)", () => {
    for (const p of PARAMETER_PAGES)
      for (const q of flat(p.questionGroups))
        expect(questionViolations(q), q).toHaveLength(0);
  });

  it("no page regressed below the pre-Day-7 baseline of 3 questions", () => {
    for (const p of PARAMETER_PAGES)
      expect(flat(p.questionGroups).length).toBeGreaterThanOrEqual(3);
  });
});

describe("day7 questions — panels + pregnancy migrated (positive)", () => {
  it("every panel pillar has non-empty ordered question groups", () => {
    for (const slug of ALL_PANEL_SLUGS) {
      const pillar = getPanelPillar(slug)!;
      expect(flat(pillar.questionGroups).length).toBeGreaterThanOrEqual(3);
      for (const g of pillar.questionGroups) expect(g.questions.length).toBeGreaterThan(0);
      assertOrdered(pillar.questionGroups);
    }
  });

  it("every pregnancy test has non-empty ordered question groups (safe)", () => {
    for (const t of PREGNANCY_TESTS) {
      expect(flat(t.questionGroups).length).toBeGreaterThanOrEqual(3);
      for (const g of t.questionGroups) expect(g.questions.length).toBeGreaterThan(0);
      assertOrdered(t.questionGroups);
      for (const q of flat(t.questionGroups)) expect(questionViolations(q), q).toHaveLength(0);
    }
  });
});

describe("day7 questions — edge", () => {
  it("a group with a single question is valid (renders without a broken accordion)", () => {
    // Many params have single-question 'what_to_do_next'/'about_retesting' groups.
    const singles = PARAMETER_PAGES.flatMap((p) =>
      p.questionGroups.filter((g) => g.questions.length === 1),
    );
    expect(singles.length).toBeGreaterThan(0);
    for (const g of singles) expect(g.questions[0].trim().length).toBeGreaterThan(0);
  });
});
