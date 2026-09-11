/**
 * tests/session1-combinations.test.ts — Session 1 Task 6. The new high-value
 * combination rules (CBC, thyroid, diabetes, liver, kidney). Each must fire when
 * its parameters match, carry a named source, and never cross the T2 line.
 */
import { describe, it, expect } from "vitest";
import { COMBINATION_RULES, type FlagPattern } from "@/lib/questions/combinations";
import {
  buildReportSummary,
  buildSynthesisPartB,
  summarySafetyViolations,
  MAX_PART_B_STATEMENTS,
  type SynthParam,
} from "@/lib/results/synthesis";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const NEW_IDS = [
  "hb-mcv-ferritin-iron-deficiency",
  "hb-mcv-macrocytic",
  "hb-rdw-anisocytosis",
  "wbc-neutrophils-neutrophilia",
  "platelets-mpv",
  "tsh-ft4-overt-hypothyroid",
  "tsh-ft4-hyperthyroid",
  "tsh-antitpo-autoimmune",
  "hba1c-tg-hdl-metabolic",
  "glucose-hba1c-acute-vs-chronic",
  "alt-ast-bilirubin-hepatocellular",
  "alp-ggt-cholestatic",
  "creatinine-normal-egfr-low",
];

const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));

const flagFor = (p: FlagPattern): string =>
  p === "normal" ? "normal" : p === "low" ? "low" : "high";

function paramsFor(id: string): SynthParam[] {
  const rule = byId.get(id)!;
  return rule.params.map((rp) => ({
    canonical: rp.canonical,
    value: 5,
    unit: "u",
    flag: flagFor(rp.pattern),
    refLow: 0,
    refHigh: 10,
  }));
}

describe("Task 6 — the 13 new rules exist and fire", () => {
  it("all 13 new rule ids are present (24 rules total)", () => {
    for (const id of NEW_IDS) expect(byId.has(id), id).toBe(true);
    expect(COMBINATION_RULES.length).toBe(24); // fix-3: +ldl-high-hdl-low, +non-hdl-high-hdl-low
  });

  it("positive: each new rule fires when all its params match", () => {
    for (const id of NEW_IDS) {
      const b = buildSynthesisPartB(paramsFor(id));
      expect(b.some((x) => x.ruleId === id), id).toBe(true);
    }
  });

  it("negative: a new rule does NOT fire when a param is missing or mismatched", () => {
    for (const id of NEW_IDS) {
      const rule = byId.get(id)!;
      // Flip the LAST param's flag to a non-matching value.
      const params = paramsFor(id);
      const last = params[params.length - 1];
      const lastPattern = rule.params[rule.params.length - 1].pattern;
      last.flag = lastPattern === "normal" ? "high" : "normal";
      const b = buildSynthesisPartB(params);
      expect(b.some((x) => x.ruleId === id), id).toBe(false);
    }
  });
});

describe("Task 6 — every rule is well-formed and safe", () => {
  it("groupLabel, readTogether and source are all non-empty on every rule", () => {
    for (const r of COMBINATION_RULES) {
      expect(r.groupLabel.trim().length, r.id).toBeGreaterThan(0);
      expect(r.readTogether.trim().length, r.id).toBeGreaterThan(0);
      expect(r.source.body.trim().length, r.id).toBeGreaterThan(0);
      expect(r.source.detail.trim().length, r.id).toBeGreaterThan(0);
      // The question builder names the user's values and returns prose.
      const q = r.question(r.params.map(() => ({ value: 1, unit: "u" })));
      expect(q.trim().length, r.id).toBeGreaterThan(0);
    }
  });

  it("negative: no new rule's Part B text crosses the T2/T3 line", () => {
    for (const id of NEW_IDS) {
      const summary = buildReportSummary(paramsFor(id));
      expect(summarySafetyViolations(summary), id).toHaveLength(0);
      for (const b of summary.partB) {
        expect(diagnosticInferenceViolations(b.text), `${id}:${b.ruleId}`).toHaveLength(0);
        expect(predictionViolations(b.text), `${id}:${b.ruleId}`).toHaveLength(0);
      }
    }
  });

  it("every named pattern rule carries a cannotConclude (Task 3 contract holds)", () => {
    for (const r of COMBINATION_RULES) {
      if (r.patternName) {
        expect(r.patternSource, r.id).toBeTruthy();
        expect(r.cannotConclude?.trim(), r.id).toBeTruthy();
      }
      if (r.nextTests) expect(r.nextTestsSource, r.id).toBeTruthy();
    }
  });
});

describe("Task 6 — edges", () => {
  it("two rules sharing a parameter both fire without conflict (iron triad + ferritin-hb)", () => {
    const params: SynthParam[] = [
      { canonical: "Hemoglobin", value: 9, unit: "g/dL", flag: "low", refLow: 12, refHigh: 16 },
      { canonical: "MCV", value: 70, unit: "fL", flag: "low", refLow: 83, refHigh: 101 },
      { canonical: "Ferritin", value: 5, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 300 },
    ];
    const b = buildSynthesisPartB(params);
    const ids = b.map((x) => x.ruleId);
    expect(ids).toContain("ferritin-hb");
    expect(ids).toContain("hb-mcv-ferritin-iron-deficiency");
  });

  it("MAX_PART_B cap (4) still applies even when many rules could fire", () => {
    const params: SynthParam[] = [
      { canonical: "Hemoglobin", value: 9, unit: "g/dL", flag: "low", refLow: 12, refHigh: 16 },
      { canonical: "MCV", value: 70, unit: "fL", flag: "low", refLow: 83, refHigh: 101 },
      { canonical: "Ferritin", value: 5, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 300 },
      { canonical: "RDW", value: 20, unit: "%", flag: "high", refLow: 11, refHigh: 15 },
      { canonical: "WBC", value: 15, unit: "k/µL", flag: "high", refLow: 4, refHigh: 11 },
      { canonical: "Neutrophils", value: 85, unit: "%", flag: "high", refLow: 40, refHigh: 75 },
    ];
    expect(buildSynthesisPartB(params).length).toBeLessThanOrEqual(MAX_PART_B_STATEMENTS);
  });
});
