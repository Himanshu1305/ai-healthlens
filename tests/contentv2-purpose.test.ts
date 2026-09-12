/**
 * Content V2 — Phase 2: purpose, analogy and confusable-pair cross-links.
 *
 * Every parameter now answers "so what?" — what it does in the body, why a
 * doctor looks at it, and what it connects to that a person cares about. The
 * purpose must be DISTINCT from the four related prose fields, carry a citation,
 * and never diagnose or name a drug. Confusable pairs cross-link both ways.
 */
import { describe, it, expect } from "vitest";
import {
  PARAMETER_PAGES,
  getParameterPage,
  getParameterPageByCanonical,
} from "@/content/parameters/data";
import { sharedConsecutiveWordRun } from "@/lib/content/plain-language";
import { BANNED_DRUG_NAMES } from "@/lib/content/citations";
import en from "@/locales/en.json";

const CITATION_RE = /\[[^\]]+\]/;
const DIAGNOSIS_RE =
  /\b(diagnos(e|is|ing)|screen for|detect disease|you have (diabetes|cancer|an[ae]mia)|cure|medically reviewed|ai doctor)\b/i;

describe("contentv2 phase 2 — purpose (positive)", () => {
  it("all 154 parameters have a non-empty purpose", () => {
    // 151 baseline + 3 FIXES2 tumour markers.
    expect(PARAMETER_PAGES.length).toBe(164);
    for (const p of PARAMETER_PAGES) {
      expect(p.purpose.trim().length, `${p.canonical} purpose empty`).toBeGreaterThan(0);
    }
  });

  it("every purpose carries at least one inline citation", () => {
    for (const p of PARAMETER_PAGES) {
      expect(CITATION_RE.test(p.purpose), `${p.canonical} purpose uncited`).toBe(true);
    }
  });

  it("CRP and hs-CRP each have comparedWith pointing at the other", () => {
    const crp = getParameterPageByCanonical("CRP")!;
    const hs = getParameterPageByCanonical("hs-CRP")!;
    expect(crp.comparedWith?.slug).toBe("hs-crp");
    expect(hs.comparedWith?.slug).toBe("crp");
    expect(crp.comparedWith?.difference.length).toBeGreaterThan(0);
    expect(hs.comparedWith?.difference.length).toBeGreaterThan(0);
  });

  it("the purpose H2 is phrased as a question", () => {
    expect(en.parameters.qPurpose.trim().endsWith("?")).toBe(true);
  });
});

describe("contentv2 phase 2 — purpose (negative)", () => {
  it("purpose shares <=3 consecutive words with the four related fields (ALL 151)", () => {
    const offenders: string[] = [];
    for (const p of PARAMETER_PAGES) {
      for (const [field, text] of [
        ["inPlainWords", p.inPlainWords],
        ["answerLede", p.answerLede],
        ["whatItIs", p.whatItIs],
        ["whyTested", p.whyTested],
      ] as const) {
        const run = sharedConsecutiveWordRun(p.purpose, text);
        if (run.length > 3) offenders.push(`${p.canonical} ↔ ${field}: "${run.join(" ")}"`);
      }
    }
    expect(offenders, offenders.join("\n")).toEqual([]);
  });

  it("no purpose contains a diagnosis phrase or a drug name", () => {
    for (const p of PARAMETER_PAGES) {
      expect(DIAGNOSIS_RE.test(p.purpose), `${p.canonical}: diagnosis phrasing`).toBe(false);
      const lower = p.purpose.toLowerCase();
      for (const drug of BANNED_DRUG_NAMES)
        expect(lower.includes(drug), `${p.canonical}: drug "${drug}"`).toBe(false);
    }
  });

  it("no analogy contains the banned pipe/plaque metaphor", () => {
    for (const p of PARAMETER_PAGES) {
      if (!p.analogy) continue;
      expect(/plaque.*pipe|pipe.*plaque|clogg?ed pipe|blocked pipe/i.test(p.analogy)).toBe(false);
    }
  });

  it("every comparedWith.slug resolves to a real parameter (no dead links)", () => {
    for (const p of PARAMETER_PAGES) {
      if (!p.comparedWith) continue;
      expect(
        getParameterPage(p.comparedWith.slug),
        `${p.canonical} → ${p.comparedWith.slug} is a dead link`,
      ).not.toBeNull();
      // and the counterpart must carry a document title (citation standard)
      expect(p.comparedWith.source.document?.trim().length ?? 0).toBeGreaterThan(0);
    }
  });

  it("confusable cross-links are symmetric where both pages exist", () => {
    // If A links to B as its counterpart, B should link back to A.
    for (const p of PARAMETER_PAGES) {
      if (!p.comparedWith) continue;
      const other = getParameterPage(p.comparedWith.slug);
      if (!other) continue;
      expect(other.comparedWith?.slug, `${other.canonical} should link back to ${p.slug}`).toBe(
        p.slug,
      );
    }
  });
});

describe("contentv2 phase 2 — purpose (edge)", () => {
  it("a parameter with no honest analogy has analogy undefined (not forced)", () => {
    // Ratios / computed values should generally not carry a forced analogy.
    const anionGap = getParameterPageByCanonical("Anion Gap")!;
    expect(anionGap.analogy).toBeUndefined();
    // and at least a meaningful fraction of parameters honestly have none
    const withAnalogy = PARAMETER_PAGES.filter((p) => p.analogy).length;
    expect(withAnalogy).toBeLessThan(PARAMETER_PAGES.length);
    expect(withAnalogy).toBeGreaterThan(0);
  });

  it("a parameter with no counterpart has comparedWith undefined", () => {
    expect(getParameterPageByCanonical("Vitamin D (25-OH)")!.comparedWith).toBeUndefined();
    expect(getParameterPageByCanonical("Sodium")!.comparedWith).toBeUndefined();
  });

  it("an obscure parameter still has a meaningful (not filler) purpose", () => {
    for (const name of ["Anion Gap", "RDW", "MCV"]) {
      const p = getParameterPageByCanonical(name)!;
      // "meaningful" ≈ at least two sentences of real content
      expect(p.purpose.split(/[.!?]\s/).filter((s) => s.trim().length > 8).length).toBeGreaterThanOrEqual(2);
      expect(p.purpose.length).toBeGreaterThan(80);
    }
  });
});
