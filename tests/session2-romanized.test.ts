/**
 * tests/session2-romanized.test.ts — Session 2 Task 5. Every Hindi parameter
 * page surfaces a Romanised (Latin-script) search-query FAQ with a Devanagari
 * answer — natural, under 15 words, no banned phrase, no health claim.
 */
import { describe, it, expect } from "vitest";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { romanizedSearchFaq, hindiFaqsWithRomanized } from "@/content/hi/romanized";

const DEVANAGARI = /[ऀ-ॿ]/;
const LATIN = /[A-Za-z]/;
const BANNED_HI = ["ठीक करता है", "ठीक कर देता", "इलाज", "दवाई", "दवा दें"];

describe("Task 5 — Romanised Hindi search FAQ", () => {
  it("every Hindi page gets one Romanised FAQ (Latin question, Devanagari answer)", () => {
    for (const p of HINDI_PARAMETERS) {
      const faq = romanizedSearchFaq(p);
      expect(LATIN.test(faq.q), `${p.slug} q latin`).toBe(true);
      expect(DEVANAGARI.test(faq.q), `${p.slug} q not devanagari`).toBe(false);
      expect(DEVANAGARI.test(faq.a), `${p.slug} a devanagari`).toBe(true);
    }
  });

  it("the Romanised question is a real query, under 15 words, not a health claim", () => {
    for (const p of HINDI_PARAMETERS) {
      const q = romanizedSearchFaq(p).q;
      expect(q.split(/\s+/).length, `${p.slug} words`).toBeLessThan(15);
      expect(q.endsWith("?"), `${p.slug} query form`).toBe(true);
      expect(q.toLowerCase(), p.slug).not.toContain("cure");
    }
  });

  it("the injected FAQ carries no banned phrase, no diagnosis, no medicine", () => {
    for (const p of HINDI_PARAMETERS) {
      const { q, a } = romanizedSearchFaq(p);
      const blob = `${q} ${a}`;
      for (const b of BANNED_HI) expect(blob.includes(b), `${p.slug}: ${b}`).toBe(false);
      for (const b of ["diagnose", "cure"]) expect(blob.toLowerCase().includes(b), `${p.slug}: ${b}`).toBe(false);
    }
  });

  it("never calls a missing range or a study cut-off the normal range, or a urine test a blood test", () => {
    const answer = (slug: string) => romanizedSearchFaq(HINDI_PARAMETERS.find((p) => p.slug === slug)!).a;
    for (const slug of ["widal-s-typhi-o", "blood-group-abo"]) expect(answer(slug)).not.toContain("सामान्य रेंज");
    expect(answer("urine-protein")).not.toContain("ब्लड");
    expect(answer("hemoglobin")).toContain("ब्लड");
  });

  it("the rendered FAQ list appends the Romanised FAQ (≥5 total)", () => {
    for (const p of HINDI_PARAMETERS) {
      const all = hindiFaqsWithRomanized(p);
      expect(all.length).toBe(p.faqs.length + 1);
      expect(all[all.length - 1].q).toBe(romanizedSearchFaq(p).q);
    }
  });

  it("the source HINDI_PARAMETERS keep their Devanagari-only questions (invariant)", () => {
    for (const p of HINDI_PARAMETERS) {
      for (const f of p.faqs) expect(DEVANAGARI.test(f.q), `${p.slug}`).toBe(true);
    }
  });
});
