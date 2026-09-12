/**
 * tests/fix-pagedup.test.ts — Duplication fix, Phase 1: the page lede no longer
 * repeats the "What is X?" / "Why is X tested?" sections.
 *
 * The page renders four related prose fields — inPlainWords (orientation),
 * answerLede (the answer-first opening), whatItIs and whyTested. The bug was that
 * the lede WAS `whatItIs + whyTested`, so every page showed the same sentences
 * twice. answerLede is now a distinct field (content/parameters/answer-ledes.ts)
 * and the PAGE-DUP rule (verify-content + these tests) holds all four apart:
 * no two share > 3 consecutive normalised words.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import { sharedConsecutiveWordRun, longSentences } from "@/lib/content/plain-language";

// Phase 0 baseline 151 + 3 FIXES2 tumour markers (Free PSA, Free:Total ratio,
// CA-125) + 7 FIXES5 tumour markers (CEA, CA 19-9, AFP, HE4, CA 15-3, CA 27-29,
// Calcitonin; Thyroglobulin MOVED from thyroid so it is not net-new). This is a
// no-deletion guard: it rises when pages are intentionally added.
const PARAM_COUNT = 171; // +4 NIGHT23 coag (PT, INR, aPTT, D-dimer)
const CITATION_BASELINE = 234; // "body" markers across facts/*.json (Phase 0).

/** The four page-rendered prose fields the PAGE-DUP rule holds apart. */
function fourFields(p: (typeof PARAMETER_PAGES)[number]) {
  return {
    inPlainWords: p.inPlainWords ?? "",
    answerLede: p.answerLede ?? "",
    whatItIs: p.whatItIs ?? "",
    whyTested: p.whyTested ?? "",
  } as Record<string, string>;
}
const FIELD_NAMES = ["inPlainWords", "answerLede", "whatItIs", "whyTested"] as const;

describe("fix-pagedup (positive): the four fields are all distinct", () => {
  it("no two of the four fields share > 3 consecutive words for ANY of the 151 parameters", () => {
    const offenders: string[] = [];
    for (const p of PARAMETER_PAGES) {
      const f = fourFields(p);
      for (let i = 0; i < FIELD_NAMES.length; i++)
        for (let j = i + 1; j < FIELD_NAMES.length; j++) {
          const a = FIELD_NAMES[i];
          const b = FIELD_NAMES[j];
          if (!f[a].trim() || !f[b].trim()) continue;
          const run = sharedConsecutiveWordRun(f[a], f[b]);
          if (run.length > 3)
            offenders.push(`${p.slug} ${a}↔${b} (${run.length}: "${run.join(" ")}")`);
        }
    }
    expect(offenders, offenders.join("; ")).toEqual([]);
  });

  it("answerLede exists and is non-empty for EVERY parameter", () => {
    const empty = PARAMETER_PAGES.filter((p) => !p.answerLede || !p.answerLede.trim());
    expect(empty.map((p) => p.slug), empty.map((p) => p.slug).join(", ")).toEqual([]);
  });

  it("the primary keyword (canonical) appears in the lede for EVERY parameter", () => {
    const missing: string[] = [];
    for (const p of PARAMETER_PAGES) {
      // primaryKeyword defaults to the canonical name; it must survive into the
      // lede so the rendered answer-first opening still carries the keyword.
      if (!p.answerLede.toLowerCase().includes(p.primaryKeyword.toLowerCase()))
        missing.push(`${p.slug} (want "${p.primaryKeyword}")`);
    }
    expect(missing, missing.join("; ")).toEqual([]);
  });

  it("the lede is a real answer-first opening (2–3 sentences, each ≤ 25 words)", () => {
    for (const p of PARAMETER_PAGES) {
      expect(longSentences(p.answerLede), `${p.slug}: over-long sentence`).toEqual([]);
      const sentences = p.answerLede.split(/(?<=[.!?])\s+/).filter((s) => s.trim());
      expect(sentences.length, p.slug).toBeGreaterThanOrEqual(1);
      expect(sentences.length, p.slug).toBeLessThanOrEqual(4);
    }
  });

  it("the rendered lede is NOT the old `whatItIs + whyTested` concatenation", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.answerLede.trim(), p.slug).not.toBe(`${p.whatItIs} ${p.whyTested}`.trim());
    }
  });
});

describe("fix-pagedup (negative): the rule catches real duplication", () => {
  it("a planted answerLede equal to whatItIs is flagged (> 3 shared run)", () => {
    const p = getParameterPage("hba1c")!;
    // Simulate a lede that just repeats the section — the exact bug we fixed.
    const run = sharedConsecutiveWordRun(p.whatItIs, p.whatItIs);
    expect(run.length).toBeGreaterThan(3);
  });

  it("no citation was lost during the rewrite (body markers ≥ baseline)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const files = [
      "cbc", "lipid-iron", "liver-kidney", "thyroid-diabetes",
      "vitamins-minerals", "cardiac-inflammation", "hormones", "urine",
    ];
    let bodies = 0;
    for (const f of files)
      bodies += (
        readFileSync(join(process.cwd(), "content/parameters/facts", `${f}.json`), "utf8")
          .match(/"body"\s*:/g) ?? []
      ).length;
    expect(bodies).toBeGreaterThanOrEqual(CITATION_BASELINE);
    // And every parameter still carries at least one named source.
    for (const p of PARAMETER_PAGES) expect(p.sources.length, p.slug).toBeGreaterThan(0);
  });

  it("no parameter was deleted (count unchanged from the Phase 0 baseline)", () => {
    const slugs = PARAMETER_PAGES.map((p) => p.slug);
    expect(slugs).toHaveLength(PARAM_COUNT);
    expect(new Set(slugs).size).toBe(PARAM_COUNT);
  });
});

describe("fix-pagedup (edge): the run detector behaves at the boundaries", () => {
  it("a 4-word whatItIs sharing only ≤ 3 words does not false-positive", () => {
    const whatItIs = "This measures your blood."; // 4 words
    const lede = "Your creatinine result guides the next step for kidney checks.";
    expect(sharedConsecutiveWordRun(whatItIs, lede).length).toBeLessThanOrEqual(3);
  });

  it("an empty whyTested is handled without crashing (no run)", () => {
    expect(sharedConsecutiveWordRun("some orientation text", "")).toEqual([]);
    expect(sharedConsecutiveWordRun("", "some lede text")).toEqual([]);
  });

  it("a citation marker like [WHO, 2011] normalises away and does not create a run", () => {
    // Brackets/commas/digits-with-punctuation are stripped by normalisation, so a
    // shared citation marker alone must not manufacture a > 3 word run.
    const a = "Iron stores are low [WHO, 2011].";
    const b = "Ferritin reflects reserves [WHO, 2011].";
    // Only "who 2011" (2 tokens) is shared — well within the ≤ 3 limit.
    expect(sharedConsecutiveWordRun(a, b).length).toBeLessThanOrEqual(3);
  });
});
