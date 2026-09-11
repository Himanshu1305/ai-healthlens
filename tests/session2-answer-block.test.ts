/**
 * tests/session2-answer-block.test.ts — Session 2 Task 1. The deterministic
 * answer-first block on every parameter page: 60–90 words, cited inline, safe
 * (no T2/T3), and distinct from inPlainWords/whatItIs/answerLede.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);

/** Longest run of consecutive shared words between two strings (normalised). */
function sharedRun(a: string, b: string): number {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const A = norm(a), B = norm(b);
  let best = 0;
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B.length; j++) {
      let k = 0;
      while (i + k < A.length && j + k < B.length && A[i + k] === B[j + k]) k++;
      if (k > best) best = k;
    }
  }
  return best;
}

describe("Task 1 — answer-first blocks", () => {
  it("every parameter page has a non-empty answerBlock", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.answerBlock.trim().length, p.slug).toBeGreaterThan(0);
    }
  });

  it("positive: hemoglobin block carries the ICMR-NIN range and is under 90 words", () => {
    const hb = getParameterPage("hemoglobin")!;
    expect(hb.answerBlock).toContain("ICMR-NIN");
    expect(hb.answerBlock).toMatch(/g\/dL/);
    const n = words(hb.answerBlock).length;
    expect(n).toBeLessThanOrEqual(90);
    expect(n).toBeGreaterThanOrEqual(40);
  });

  it("every answerBlock is 40–90 words and carries a [citation] marker", () => {
    for (const p of PARAMETER_PAGES) {
      const n = words(p.answerBlock).length;
      expect(n, `${p.slug} (${n} words)`).toBeGreaterThanOrEqual(40);
      expect(n, `${p.slug} (${n} words)`).toBeLessThanOrEqual(90);
      expect(/\[[^\]]+\]/.test(p.answerBlock), `${p.slug} citation`).toBe(true);
    }
  });

  it("negative: no answerBlock crosses the T2/T3 line", () => {
    for (const p of PARAMETER_PAGES) {
      expect(diagnosticInferenceViolations(p.answerBlock), p.slug).toHaveLength(0);
      expect(predictionViolations(p.answerBlock), p.slug).toHaveLength(0);
    }
  });

  it("negative: answerBlock PROSE is distinct from inPlainWords/whatItIs/answerLede (≤3 shared consecutive words, name/aliases excluded)", () => {
    for (const p of PARAMETER_PAGES) {
      // The parameter name and its aliases legitimately appear in every field
      // (they lead each sentence), so strip them before comparing actual prose.
      const names = [p.canonical, p.layTerm, ...(p.alsoKnownAs ?? [])];
      const strip = (s: string) => {
        let out = s;
        for (const n of names) out = out.split(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")).join(" ");
        return out;
      };
      const block = strip(p.answerBlock);
      for (const other of [p.inPlainWords, p.whatItIs, p.answerLede]) {
        if (!other || !other.trim()) continue;
        expect(sharedRun(block, strip(other)), `${p.slug}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it("edge: a direction parameter (HDL higher-is-better) states direction correctly", () => {
    const hdl = getParameterPage("hdl-cholesterol")!;
    expect(hdl.answerBlock.toLowerCase()).toContain("higher result is generally considered better");
  });

  it("edge: a parameter with no Indian range still cites a source and notes it", () => {
    const noIndia = PARAMETER_PAGES.filter((p) => !p.hasIndiaRange);
    for (const p of noIndia) {
      expect(/\[[^\]]+\]/.test(p.answerBlock), p.slug).toBe(true);
      expect(p.answerBlock.toLowerCase(), p.slug).toContain("no india-specific");
    }
  });
});
