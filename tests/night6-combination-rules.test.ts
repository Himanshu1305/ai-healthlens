/**
 * tests/night6-combination-rules.test.ts — NIGHT6 Task 8. Rules 81–100 (80 → 100).
 * Each fires on matching values (question engine + Part B), none fire on an
 * all-normal report, every string is T2-clean, every rule links to a pattern page,
 * and rule 92 (the autoimmune cluster, closest to the T2 line) implies no diagnosis.
 * Labelled POSITIVE / NEGATIVE / EDGE / CROSS-SURFACE.
 */
import { describe, it, expect } from "vitest";
import { COMBINATION_RULES, type ComboValue } from "@/lib/questions/combinations";
import { NIGHT6_COMBINATION_RULES } from "@/lib/questions/combinations-night6";
import { buildSynthesisPartB, patternSlugForRule, type SynthParam } from "@/lib/results/synthesis";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { isApprovedBody } from "@/lib/content/citations";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const IDS = NIGHT6_COMBINATION_RULES.map((r) => r.id);

/** A report where every param of `rule` matches its pattern (value/ranges synthetic). */
function matching(rule: (typeof NIGHT6_COMBINATION_RULES)[number]): SynthParam[] {
  return rule.params.map((p) => {
    const flag = p.pattern === "low" ? "low" : p.pattern === "normal" ? "normal" : "high";
    const value = flag === "low" ? 1 : flag === "high" ? 9 : 5;
    return { canonical: p.canonical, value, unit: "u", flag, refLow: 3, refHigh: 7 };
  });
}

function strings(rule: (typeof NIGHT6_COMBINATION_RULES)[number]): string[] {
  const vals: ComboValue[] = rule.params.map(() => ({ value: 42, unit: "u" }));
  return [rule.question(vals), rule.groupLabel, rule.readTogether, rule.patternName ?? "", rule.nextTests ?? "", rule.cannotConclude ?? ""].filter(Boolean);
}

describe("NIGHT6 Task 8 — POSITIVE", () => {
  it("100 rules total, 20 new, ids unique", () => {
    expect(COMBINATION_RULES.length).toBe(100);
    expect(NIGHT6_COMBINATION_RULES.length).toBe(20);
    expect(new Set(COMBINATION_RULES.map((r) => r.id)).size).toBe(100);
    for (const id of IDS) expect(COMBINATION_RULES.some((r) => r.id === id), id).toBe(true);
  });

  it("every param is a real parameter; every source approved; patternName ⇒ patternSource + cannotConclude", () => {
    for (const r of NIGHT6_COMBINATION_RULES) {
      for (const p of r.params) expect(getParameterPageByCanonical(p.canonical), `${r.id}: ${p.canonical}`).toBeTruthy();
      for (const s of [r.source, r.patternSource, r.nextTestsSource, r.cannotConcludeSource].filter(Boolean)) {
        expect(isApprovedBody(s!.body), `${r.id}: ${s!.body}`).toBe(true);
      }
      if (r.patternName) {
        expect(r.patternSource, r.id).toBeTruthy();
        expect(r.cannotConclude, r.id).toBeTruthy();
      }
      if (r.nextTests) expect(r.nextTestsSource, r.id).toBeTruthy();
    }
  });

  for (const rule of NIGHT6_COMBINATION_RULES) {
    it(`${rule.id} fires on matching values (Part B) and names the real values in its question`, () => {
      const b = buildSynthesisPartB(matching(rule)).find((x) => x.ruleId === rule.id);
      expect(b, rule.id).toBeTruthy();
      expect(b!.text).toMatch(/\[[^\]]+\]/);
      const q = rule.question(rule.params.map(() => ({ value: 42, unit: "u" })));
      expect(q).toContain("42");
      expect(q.trim().endsWith("?")).toBe(true);
    });
  }

  it("every new rule links to a published pattern page", () => {
    for (const id of IDS) expect(patternSlugForRule(id), id).toBeTruthy();
  });

  it("rule 82 cites a PMC population meta-analysis for the cardiovascular association", () => {
    const r = NIGHT6_COMBINATION_RULES.find((x) => x.id === "homocysteine-b12-folate")!;
    expect(r.source.detail).toContain("PMC135491");
    expect(patternSlugForRule(r.id)).toBe("high-homocysteine-low-b12-low-folate");
  });
});

describe("NIGHT6 Task 8 — NEGATIVE", () => {
  it("none of the 20 fire on an all-normal report", () => {
    const all = new Map<string, SynthParam>();
    for (const r of NIGHT6_COMBINATION_RULES) {
      for (const p of r.params) all.set(p.canonical, { canonical: p.canonical, value: 5, unit: "u", flag: "normal", refLow: 3, refHigh: 7 });
    }
    const fired = buildSynthesisPartB([...all.values()]).map((b) => b.ruleId);
    for (const id of IDS) expect(fired.includes(id), id).toBe(false);
  });

  it("a rule does not fire when one parameter is missing or in the wrong direction", () => {
    for (const rule of NIGHT6_COMBINATION_RULES) {
      const params = matching(rule);
      const missing = params.slice(1);
      expect(buildSynthesisPartB(missing).some((b) => b.ruleId === rule.id), `${rule.id} missing`).toBe(false);
      const flipped = params.map((p, i) => (i === 0 ? { ...p, flag: p.flag === "low" ? "high" : "low" } : p));
      expect(buildSynthesisPartB(flipped).some((b) => b.ruleId === rule.id), `${rule.id} flipped`).toBe(false);
    }
  });

  it("T2 GATE: every string of all 20 rules + their rendered Part B text passes both checkers", () => {
    let checked = 0;
    for (const rule of NIGHT6_COMBINATION_RULES) {
      const b = buildSynthesisPartB(matching(rule)).find((x) => x.ruleId === rule.id)!;
      for (const s of [...strings(rule), b.text]) {
        expect(diagnosticInferenceViolations(s), `${rule.id}: "${s}"`).toHaveLength(0);
        expect(predictionViolations(s), `${rule.id}: "${s}"`).toHaveLength(0);
        expect(s.toLowerCase(), rule.id).not.toMatch(/you have|diagnos(e|ed|ing)\b/);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe("NIGHT6 Task 8 — EDGE (rule 92, closest to the T2 line)", () => {
  const r92 = NIGHT6_COMBINATION_RULES.find((x) => x.id === "ana-esr-autoimmune-context")!;
  it("names no condition, has no patternName, and states the need for clinical + serological criteria", () => {
    const blob = strings(r92).join(" ").toLowerCase();
    for (const bad of ["lupus", "sle", "rheumatoid", "autoimmune disease", "you may have", "suggests"]) {
      expect(blob.includes(bad), bad).toBe(false);
    }
    expect(r92.patternName).toBeUndefined();
    expect(r92.readTogether).toMatch(/clinical and serological criteria/);
    expect(r92.cannotConclude).toMatch(/common in healthy people/);
  });

  it("the rendered Part B sentence for rule 92 is context only", () => {
    const b = buildSynthesisPartB(matching(r92)).find((x) => x.ruleId === r92.id)!;
    expect(b.text).not.toMatch(/Doctors call this pattern/);
    expect(b.text).toMatch(/\[American College of Rheumatology\]/);
  });
});

describe("NIGHT6 Task 8 — CROSS-SURFACE", () => {
  it("rule 82 appears in Part B for a Homocysteine + B12 + Folate report with other values normal", () => {
    const params: SynthParam[] = [
      { canonical: "Homocysteine", value: 22, unit: "µmol/L", flag: "high", refLow: 5, refHigh: 15 },
      { canonical: "Vitamin B12", value: 150, unit: "pg/mL", flag: "low", refLow: 200, refHigh: 900 },
      { canonical: "Folate", value: 2.1, unit: "ng/mL", flag: "low", refLow: 3, refHigh: 17 },
      { canonical: "Hemoglobin", value: 14, unit: "g/dL", flag: "normal", refLow: 12, refHigh: 15 },
    ];
    const b = buildSynthesisPartB(params).find((x) => x.ruleId === "homocysteine-b12-folate");
    expect(b).toBeTruthy();
    expect(b!.text).toContain("homocysteine with vitamin B12 and folate");
    expect(b!.text).toContain("[American Heart Association]");
    expect(b!.text).toContain("Doctors call this pattern a B-vitamin and homocysteine pattern");
  });
});
