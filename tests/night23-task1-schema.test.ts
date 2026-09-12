/**
 * tests/night23-task1-schema.test.ts — NIGHT23 Task 1 (retrofit FAQPage +
 * speakable + MedicalCondition about-links + Twitter title, across all pages).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { medicalWebPage, faqPage } from "@/lib/seo/jsonld";
import { conditionsForParameter, PARAMETER_CONDITIONS } from "@/content/parameters/condition-links";
import { PARAMETER_PAGES } from "@/content/parameters/data";

const node = (conditions: string[], selectors: string[]) =>
  medicalWebPage({
    name: "Hemoglobin", description: "d", url: "https://readmyreport.com/parameters/hemoglobin",
    aboutName: "Hemoglobin", lastReviewed: "2026-09-13", conditions, speakableSelectors: selectors,
  }) as Record<string, unknown>;

describe("Task 1 — FAQPage + speakable + MedicalCondition retrofit", () => {
  it("POSITIVE: FAQPage JSON-LD is valid for a page with FAQs", () => {
    const f = faqPage([{ q: "What is Hemoglobin?", a: "A protein." }]) as Record<string, unknown>;
    expect(f["@type"]).toBe("FAQPage");
    expect((f.mainEntity as unknown[]).length).toBe(1);
  });

  it("POSITIVE: about is an array — MedicalTest first, then MedicalCondition entities", () => {
    const about = node(["Anaemia"], [".answer-first-block"]).about as Record<string, unknown>[];
    expect(Array.isArray(about)).toBe(true);
    expect(about[0]["@type"]).toBe("MedicalTest");
    expect(about[1]).toEqual({ "@type": "MedicalCondition", name: "Anaemia" });
  });

  it("POSITIVE: speakable points at the answer-first block selectors", () => {
    const s = node([], [".answer-first-block", ".parameter-summary"]).speakable as Record<string, unknown>;
    expect(s["@type"]).toBe("SpeakableSpecification");
    expect(s.cssSelector).toEqual([".answer-first-block", ".parameter-summary"]);
  });

  it("NEGATIVE: a MedicalTest about-node never carries a real usedToDiagnose (we never diagnose)", () => {
    const about = node([], []).about as Record<string, unknown>[];
    expect(about[0].usedToDiagnose).toEqual([]);
    // no speakable emitted when no selectors given
    expect(node([], []).speakable).toBeUndefined();
  });

  it("EDGE: a parameter with no associated condition yields a single-element about array", () => {
    expect(conditionsForParameter("Some Unknown Marker")).toEqual([]);
    const about = node([], [".answer-first-block"]).about as unknown[];
    expect(about).toHaveLength(1);
  });

  it("the parameter page wires conditions + speakable + answer-first-block + twitter title", () => {
    const src = readFileSync(
      join(fileURLToPath(new URL(".", import.meta.url)), "../app/parameters/[slug]/page.tsx"),
      "utf8",
    );
    expect(src).toMatch(/conditions: conditionsForParameter\(p\.canonical\)/);
    expect(src).toMatch(/speakableSelectors: \[".answer-first-block"/);
    expect(src).toMatch(/className="answer-first-block/);
    expect(src).toMatch(/twitter: \{\s*title: p\.title/);
  });

  it("every mapped condition belongs to a real parameter canonical", () => {
    const canonicals = new Set(PARAMETER_PAGES.map((p) => p.canonical));
    for (const key of Object.keys(PARAMETER_CONDITIONS)) {
      expect(canonicals.has(key), key).toBe(true);
    }
  });
});
