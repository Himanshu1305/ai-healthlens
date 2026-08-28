/**
 * tests/synthesis-glossary.test.ts — glossary page + inline links (Phase 3).
 */
import { describe, it, expect } from "vitest";
import {
  GLOSSARY,
  GLOSSARY_PAGE,
  glossaryByAnchor,
  glossaryFaqs,
} from "@/content/glossary/data";
import { createGlossarySegmenter } from "@/lib/content/glossary-links";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const DRUG = /\b(metformin|atorvastatin|insulin|levothyroxine|aspirin|ibuprofen|paracetamol)\b/i;

describe("glossary content — positive", () => {
  it("every entry has a term, anchor, definition and a question-form heading", () => {
    for (const e of GLOSSARY) {
      expect(e.term.trim()).toBeTruthy();
      expect(e.anchor.trim()).toBeTruthy();
      expect(e.definition.trim()).toBeTruthy();
      expect(e.question.trim().endsWith("?")).toBe(true);
    }
  });

  it("a numeric factual claim carries a citation", () => {
    for (const e of GLOSSARY) {
      if (/\d/.test(e.definition)) expect(e.source?.body?.trim()).toBeTruthy();
    }
  });

  it("/glossary#inflammation resolves to an entry", () => {
    const byAnchor = glossaryByAnchor();
    expect(byAnchor.get("inflammation")).toBeTruthy();
    expect(byAnchor.get("serum")).toBeTruthy();
  });

  it("the page meta is 120–155 chars and carries the primary keyword", () => {
    expect(GLOSSARY_PAGE.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(GLOSSARY_PAGE.metaDescription.length).toBeLessThanOrEqual(155);
    const kw = GLOSSARY_PAGE.primaryKeyword.toLowerCase();
    expect(GLOSSARY_PAGE.h1.toLowerCase()).toContain("glossary");
    expect(GLOSSARY_PAGE.metaDescription.toLowerCase()).toContain(kw);
  });

  it("exposes ≥4 FAQ pairs for the FAQPage JSON-LD", () => {
    expect(glossaryFaqs().length).toBeGreaterThanOrEqual(4);
  });
});

describe("glossary content — negative", () => {
  it("no definition names a condition as an inference or predicts, and no drug name", () => {
    for (const e of GLOSSARY) {
      expect(diagnosticInferenceViolations(e.definition)).toHaveLength(0);
      expect(predictionViolations(e.definition)).toHaveLength(0);
      expect(DRUG.test(e.definition)).toBe(false);
    }
  });

  it("no anchor is duplicated", () => {
    const anchors = GLOSSARY.map((e) => e.anchor);
    expect(new Set(anchors).size).toBe(anchors.length);
  });
});

describe("inline glossary links — segmenter", () => {
  it("links the first occurrence of a term", () => {
    const seg = createGlossarySegmenter();
    const out = seg.segment("This measures inflammation in your body.");
    const linked = out.find((s) => s.anchor);
    expect(linked?.anchor).toBe("inflammation");
    expect(linked?.text.toLowerCase()).toBe("inflammation");
  });

  it("links a term only once per page (first appearance)", () => {
    const seg = createGlossarySegmenter();
    const first = seg.segment("Enzyme one.");
    const second = seg.segment("Enzyme two.");
    expect(first.some((s) => s.anchor === "enzyme")).toBe(true);
    expect(second.some((s) => s.anchor === "enzyme")).toBe(false);
  });

  it("never links the page's own subject (exclusion)", () => {
    const seg = createGlossarySegmenter(["cholesterol"]);
    const out = seg.segment("Cholesterol is a waxy substance.");
    expect(out.some((s) => s.anchor === "cholesterol")).toBe(false);
  });

  it("every produced anchor resolves to a real glossary entry (no dead links)", () => {
    const anchors = new Set(GLOSSARY.map((e) => e.anchor));
    const seg = createGlossarySegmenter();
    const out = seg.segment(
      "The liver makes an enzyme, an antibody circulates in plasma, and serum is measured.",
    );
    for (const s of out) if (s.anchor) expect(anchors.has(s.anchor)).toBe(true);
  });
});
