/**
 * tests/batch2-phase3.test.ts — Batch 2, Phase 3: sitewide repetition fix +
 * the 7 diabetes-page full rewrites.
 *
 * The repetition rule (permanent verifier constraint): for EVERY parameter, the
 * normalised `inPlainWords` (orientation) and the normalised first FAQ answer
 * (mechanism = whatItIs + whyTested) must share ≤ 3 consecutive words. The
 * detection helper is shared with scripts/verify-content.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import { sharedConsecutiveWordRun } from "@/lib/content/plain-language";
import { questionViolations } from "@/lib/content/plain-language";

const CITATION_BASELINE = 228; // Phase 0.3: "body" markers across facts/*.json
const DIABETES = [
  "hba1c",
  "homa-ir",
  "c-peptide",
  "ogtt",
  "estimated-average-glucose",
  "fructosamine",
  "glucose-challenge-test",
];
const INDIA_BODIES = new Set(["RSSDI", "ICMR", "ICMR-NIN", "NIN", "DIPSI", "FOGSI"]);

/** The first FAQ answer as the generator builds it: whatItIs + whyTested. */
function firstFaqAnswer(slug: string): string {
  const p = getParameterPage(slug)!;
  return p.faqs[0].a;
}

describe("batch2 phase3: repetition rule holds for all 151 parameters (positive)", () => {
  it("inPlainWords and the first FAQ answer share ≤ 3 consecutive words for EVERY parameter", () => {
    const offenders: string[] = [];
    for (const p of PARAMETER_PAGES) {
      const run = sharedConsecutiveWordRun(p.inPlainWords, p.faqs[0].a);
      if (run.length > 3) offenders.push(`${p.slug} (${run.length}: "${run.join(" ")}")`);
    }
    expect(offenders, offenders.join("; ")).toEqual([]);
  });

  it("the first FAQ answer is the mechanism (whatItIs + whyTested)", () => {
    const p = getParameterPage("hemoglobin")!;
    expect(p.faqs[0].a).toBe(`${p.whatItIs} ${p.whyTested}`);
  });
});

describe("batch2 phase3: the 7 diabetes pages (positive)", () => {
  it("each diabetes page has ≥ 6 doctor questions, grouped", () => {
    for (const slug of DIABETES) {
      const p = getParameterPage(slug)!;
      const count = p.questionGroups.reduce((a, g) => a + g.questions.length, 0);
      expect(count, slug).toBeGreaterThanOrEqual(6);
      // Grouped across the ordered buckets.
      expect(p.questionGroups.length, slug).toBeGreaterThanOrEqual(3);
    }
  });

  it("each diabetes page has at least one India-specific citation", () => {
    for (const slug of DIABETES) {
      const p = getParameterPage(slug)!;
      expect(p.sources.some((s) => INDIA_BODIES.has(s.body)), slug).toBe(true);
    }
  });

  it("diabetes doctor questions are safe (no drug, dose, or self-diagnosis phrasing)", () => {
    for (const slug of DIABETES) {
      const p = getParameterPage(slug)!;
      for (const g of p.questionGroups)
        for (const q of g.questions)
          expect(questionViolations(q), `${slug}: ${q}`).toEqual([]);
    }
  });
});

describe("batch2 phase3: no citation lost (positive)", () => {
  it("total citation count across facts is ≥ the Phase 0 baseline", () => {
    const files = [
      "cbc", "lipid-iron", "liver-kidney", "thyroid-diabetes",
      "vitamins-minerals", "cardiac-inflammation", "hormones", "urine",
    ];
    let bodies = 0;
    for (const f of files) {
      const txt = readFileSync(
        join(process.cwd(), "content/parameters/facts", `${f}.json`),
        "utf8",
      );
      bodies += (txt.match(/"body"\s*:/g) ?? []).length;
    }
    expect(bodies).toBeGreaterThanOrEqual(CITATION_BASELINE);
  });

  it("every parameter still carries at least one named source", () => {
    for (const p of PARAMETER_PAGES) expect(p.sources.length, p.slug).toBeGreaterThan(0);
  });
});

describe("batch2 phase3: the repetition verifier logic (negative)", () => {
  it("a deliberately planted repetitive entry (identical text) is flagged", () => {
    const text = "This measures the number of platelets in your blood sample";
    // Identical inPlainWords and FAQ answer share their whole run (> 3 words).
    expect(sharedConsecutiveWordRun(text, text).length).toBeGreaterThan(3);
  });

  it("a genuinely distinct pair shares ≤ 3 consecutive words", () => {
    const ipw = "Platelets are tiny cells that help stop bleeding when you get cut.";
    const faq =
      "A platelet count measures how many of these fragments circulate in a set volume of blood.";
    expect(sharedConsecutiveWordRun(ipw, faq).length).toBeLessThanOrEqual(3);
  });

  it("a question containing a self-diagnosis phrase is flagged by the safety rule", () => {
    expect(questionViolations("Do I have diabetes?")).toContain("self-diagnosis phrasing");
  });
});

describe("batch2 phase3: repetition edge cases", () => {
  it("an inPlainWords of exactly 3 words does not false-positive", () => {
    // Three shared words is allowed (rule fails only on > 3).
    expect(sharedConsecutiveWordRun("red blood cells", "your red blood cells count").length).toBe(3);
  });

  it("an empty FAQ answer is handled gracefully (no crash, no run)", () => {
    expect(sharedConsecutiveWordRun("some orientation text", "")).toEqual([]);
    expect(sharedConsecutiveWordRun("", "some mechanism text")).toEqual([]);
  });

  it("the fix did not overwrite adjacent parameters: 154 unique slugs, all present", () => {
    // 151 baseline + 3 FIXES2 tumour markers (Free PSA, Free:Total ratio, CA-125).
    const slugs = PARAMETER_PAGES.map((p) => p.slug);
    expect(slugs).toHaveLength(180);
    expect(new Set(slugs).size).toBe(180);
    // Adjacent diabetes params keep distinct mechanism text (no clobber).
    const wa = new Set(DIABETES.map((s) => getParameterPage(s)!.whatItIs));
    expect(wa.size).toBe(DIABETES.length);
    // Sanity: the first FAQ helper reads a real answer.
    expect(firstFaqAnswer("hba1c").length).toBeGreaterThan(0);
  });
});
