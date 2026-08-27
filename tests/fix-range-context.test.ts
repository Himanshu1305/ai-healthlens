/**
 * tests/fix-range-context.test.ts — Duplication fix, Phase 3: cited
 * reference-range context (e.g. HbA1c), shown beneath the range where the
 * printed interval means different things for different people.
 *
 * Safety is the point: the note states factual context, cites a body, and points
 * back to the doctor — but never diagnoses, never says "you have", never names a
 * medication, and never tells the reader what their target is.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import { RANGE_CONTEXT } from "@/content/parameters/range-context";
import { longSentences, paragraphSentenceCount, DRUG_RE } from "@/lib/content/plain-language";

const WITH_CONTEXT = ["hba1c", "fasting-glucose", "ldl-cholesterol", "tsh"];
const CITATION_RE = /\[[^\]]+\]/;
// Phrases a range-context note must NEVER contain — it must not tell the reader
// their target, diagnose them, or name a drug.
const BANNED_PHRASES: RegExp[] = [
  /\byour target is\b/i,
  /\byou should aim for\b/i,
  /\byou have\b/i,
  /\bdiagnos/i, // diagnose / diagnosis / diagnosed
  /\bdo i have\b/i,
];

describe("fix-range-context (positive)", () => {
  it("HbA1c has a rangeContext with at least one citation", () => {
    const p = getParameterPage("hba1c")!;
    expect(p.rangeContext, "hba1c rangeContext").toBeTruthy();
    expect(p.rangeContext!.note.trim().length).toBeGreaterThan(0);
    expect(p.rangeContext!.sources.length).toBeGreaterThanOrEqual(1);
    expect(CITATION_RE.test(p.rangeContext!.note), "note carries a [Body, year] marker").toBe(true);
  });

  it("the four intended parameters all carry a cited rangeContext", () => {
    for (const slug of WITH_CONTEXT) {
      const p = getParameterPage(slug)!;
      expect(p.rangeContext, slug).toBeTruthy();
      expect(p.rangeContext!.sources.length, slug).toBeGreaterThanOrEqual(1);
      expect(CITATION_RE.test(p.rangeContext!.note), slug).toBe(true);
      // Every note points back to the doctor (the escalation).
      expect(/doctor/i.test(p.rangeContext!.note), `${slug} points to the doctor`).toBe(true);
    }
  });

  it("parameters without a rangeContext have it undefined (no empty box)", () => {
    for (const slug of ["hemoglobin", "rbc", "wbc", "creatinine", "vitamin-d-25-oh"]) {
      expect(getParameterPage(slug)!.rangeContext, slug).toBeUndefined();
    }
    // The field is applied sparingly — not invented to fill every parameter.
    const withCtx = PARAMETER_PAGES.filter((p) => p.rangeContext);
    expect(withCtx.length).toBe(Object.keys(RANGE_CONTEXT).length);
    expect(withCtx.length).toBeLessThan(PARAMETER_PAGES.length);
  });
});

describe("fix-range-context (negative): the note never oversteps", () => {
  it("no note contains a diagnosis phrase, 'you have', or a target instruction", () => {
    for (const [name, ctx] of Object.entries(RANGE_CONTEXT)) {
      for (const re of BANNED_PHRASES)
        expect(re.test(ctx.note), `${name}: matched ${re}`).toBe(false);
    }
  });

  it("no note names a medication", () => {
    for (const [name, ctx] of Object.entries(RANGE_CONTEXT))
      expect(DRUG_RE.test(ctx.note), `${name}: names a drug`).toBe(false);
  });

  it("the note component uses muted, not the critical/red token", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const src = readFileSync(join(process.cwd(), "components/RangeContextNote.tsx"), "utf8");
    expect(src).toContain("text-muted");
    expect(src).not.toMatch(/status-critical|text-red|bg-red/);
  });
});

describe("fix-range-context (edge)", () => {
  it("every note obeys S1–S8 (≤4 sentences, each ≤25 words)", () => {
    for (const [name, ctx] of Object.entries(RANGE_CONTEXT)) {
      expect(longSentences(ctx.note), `${name}: over-long sentence`).toEqual([]);
      expect(paragraphSentenceCount(ctx.note), `${name}: too many sentences`).toBeLessThanOrEqual(4);
    }
  });

  it("a parameter with rangeContext but no printed India range still resolves (HbA1c)", () => {
    const p = getParameterPage("hba1c")!;
    // HbA1c has no India-specific interval; the context note is independent of it.
    expect(p.hasIndiaRange).toBe(false);
    expect(p.rangeContext).toBeTruthy();
  });

  it("a citation marker in the note normalises without breaking the sentence rule", () => {
    // The [Body, year] marker counts toward the 25-word budget; every note stays under.
    const p = getParameterPage("ldl-cholesterol")!;
    expect(longSentences(p.rangeContext!.note)).toEqual([]);
  });
});
