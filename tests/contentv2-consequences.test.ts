/**
 * Content V2 — Phase 3: consequences of high and low, as MECHANISM not
 * PREDICTION. This is the line between health information and medical advice.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";
import { BANNED_DRUG_NAMES } from "@/lib/content/citations";
import en from "@/locales/en.json";

const CITATION_RE = /\[[^\]]+\]/;
const PREDICTION_RE =
  /\b(will develop|will cause|will get|you will (get|have|suffer)|will lead to|leads to disease|results in disease|is going to|guaranteed to|inevitably)\b/i;
const DISEASE_OUTCOME_RE =
  /\b(results in|leads? to|causes?|will cause|ends? in)\s+(?:a\s+|an\s+|the\s+)?(diabetes|osteoporosis|cancer|kidney disease|liver disease|heart disease|a heart attack|a stroke|dementia|an[ae]mia|osteomalacia|rickets|goit(?:er|re))\b/i;
const ALARM_RE = /\b(dangerous|severe|alarming)\b/i;

function allConsequences(): Array<{ canonical: string; dir: string; text: string }> {
  const out: Array<{ canonical: string; dir: string; text: string }> = [];
  for (const p of PARAMETER_PAGES) {
    if (p.consequencesHigh) out.push({ canonical: p.canonical, dir: "high", text: p.consequencesHigh });
    if (p.consequencesLow) out.push({ canonical: p.canonical, dir: "low", text: p.consequencesLow });
  }
  return out;
}

describe("contentv2 phase 3 — consequences (positive)", () => {
  it("well-established parameters have at least one direction, cited", () => {
    for (const name of [
      "Vitamin D (25-OH)",
      "Hemoglobin",
      "Calcium",
      "Potassium",
      "TSH",
      "Ferritin",
    ]) {
      const p = getParameterPageByCanonical(name)!;
      const any = p.consequencesHigh || p.consequencesLow;
      expect(any, `${name} has no consequences`).toBeTruthy();
      expect(CITATION_RE.test(any!), `${name} consequence uncited`).toBe(true);
    }
  });

  it("the consequences H2s are phrased as questions", () => {
    expect(en.parameters.qConsequencesHigh.trim().endsWith("?")).toBe(true);
    expect(en.parameters.qConsequencesLow.trim().endsWith("?")).toBe(true);
  });
});

describe("contentv2 phase 3 — consequences (negative, critical)", () => {
  it("no consequence contains a prediction phrase", () => {
    for (const c of allConsequences())
      expect(PREDICTION_RE.test(c.text), `${c.canonical} ${c.dir}: "${c.text}"`).toBe(false);
  });

  it("no consequence names a disease as an outcome for the reader", () => {
    for (const c of allConsequences())
      expect(DISEASE_OUTCOME_RE.test(c.text), `${c.canonical} ${c.dir}: "${c.text}"`).toBe(false);
  });

  it("no consequence contains a drug name", () => {
    for (const c of allConsequences()) {
      const lower = c.text.toLowerCase();
      for (const d of BANNED_DRUG_NAMES)
        expect(lower.includes(d), `${c.canonical} ${c.dir}: drug "${d}"`).toBe(false);
    }
  });

  it('no consequence uses "dangerous"/"severe"/"alarming" about the result', () => {
    for (const c of allConsequences())
      expect(ALARM_RE.test(c.text), `${c.canonical} ${c.dir}: "${c.text}"`).toBe(false);
  });

  it("every consequence carries a citation", () => {
    for (const c of allConsequences())
      expect(CITATION_RE.test(c.text), `${c.canonical} ${c.dir} uncited`).toBe(true);
  });
});

describe("contentv2 phase 3 — consequences (edge)", () => {
  it("a one-direction parameter has only that direction populated", () => {
    // HDL has a low-side mechanism only (high HDL is protective, no adverse mechanism).
    const hdl = getParameterPageByCanonical("HDL Cholesterol")!;
    expect(hdl.consequencesLow).toBeTruthy();
    expect(hdl.consequencesHigh).toBeUndefined();
  });

  it("a parameter with no citable mechanism has neither field (no empty heading)", () => {
    // A pure ratio should carry no consequences at all.
    const ratio = getParameterPageByCanonical("A/G Ratio")!;
    expect(ratio.consequencesHigh).toBeUndefined();
    expect(ratio.consequencesLow).toBeUndefined();
  });

  it("consequences are genuinely selective (not authored onto every parameter)", () => {
    const withCons = PARAMETER_PAGES.filter(
      (p) => p.consequencesHigh || p.consequencesLow,
    ).length;
    expect(withCons).toBeGreaterThan(10);
    expect(withCons).toBeLessThan(PARAMETER_PAGES.length); // NOT all 151
  });
});
