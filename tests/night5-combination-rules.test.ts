/**
 * tests/night5-combination-rules.test.ts — NIGHT5 Group D (Tasks 12–15). 20 new
 * combination rules (61–80), taking the total to 80. Each fires only when every
 * listed parameter is present, cites an approved body, and is T2-safe (the question
 * asks a doctor; groupLabel/readTogether name no condition; any patternName pairs
 * with cannotConclude).
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { COMBINATION_RULES, type ComboValue } from "@/lib/questions/combinations";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW_IDS = [
  "tsh-tg-hdl", "tsh-egfr", "hba1c-tg-hdl", "hscrp-hba1c-tg", "vitd-tsh",
  "vitd-ca-alp", "b12-folate-mcv", "ferritin-tg-ldl", "vitd-ca-alp-normal", "iron-ferritin-tsat-hb-normal",
  "ggt-tg-glucose-alt-normal", "alp-ggt-alt-ast-cholestatic", "albumin-protein-enzymes-normal", "alt-ast-deritis-low", "bilirubin-low-enzymes-normal",
  "insulin-homair-s-glucose", "urate-tg-glucose-hdl", "anc-esr-hscrp", "ldh-albumin-esr", "calcium-pth-inverse",
];

const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));

describe("NIGHT5 Group D — 20 new combination rules → 80 total", () => {
  it("POSITIVE: total is 80 and every new id is present exactly once", () => {
    expect(COMBINATION_RULES.length).toBe(100); // NIGHT6 Task 8 +20
    expect(new Set(COMBINATION_RULES.map((r) => r.id)).size).toBe(100);
    for (const id of NEW_IDS) expect(byId.has(id), id).toBe(true);
  });

  it("POSITIVE: every parameter named in a new rule is a real parameter (so the rule can fire)", () => {
    for (const id of NEW_IDS) {
      const r = byId.get(id)!;
      expect(r.params.length, id).toBeGreaterThanOrEqual(2);
      for (const p of r.params) {
        expect(getParameterPageByCanonical(p.canonical), `${id}: ${p.canonical}`).toBeTruthy();
      }
    }
  });

  it("POSITIVE: the question names the user's real values", () => {
    for (const id of NEW_IDS) {
      const r = byId.get(id)!;
      const vals: ComboValue[] = r.params.map(() => ({ value: 42, unit: "u" }));
      const q = r.question(vals);
      expect(q, id).toContain("42");
      expect(q.trim().endsWith("?"), `${id} is a question`).toBe(true);
    }
  });

  it("POSITIVE: every new rule cites an approved body; patternName pairs with cannotConclude", () => {
    const APPROVED = new Set(["ATA", "ADA", "American Heart Association", "Endocrine Society", "National Kidney Foundation", "British Society for Haematology", "AASLD", "EULAR", "NACB"]);
    for (const id of NEW_IDS) {
      const r = byId.get(id)!;
      expect(APPROVED.has(r.source.body), `${id} body=${r.source.body}`).toBe(true);
      if (r.patternName) {
        expect(r.patternSource, `${id} patternSource`).toBeTruthy();
        expect(r.cannotConclude, `${id} cannotConclude`).toBeTruthy();
      }
    }
  });

  it("NEGATIVE (T2): no new rule's question / readTogether / cannotConclude states or predicts a diagnosis", () => {
    for (const id of NEW_IDS) {
      const r = byId.get(id)!;
      const vals: ComboValue[] = r.params.map(() => ({ value: 42, unit: "u" }));
      const blob = [r.question(vals), r.groupLabel, r.readTogether, r.cannotConclude ?? ""].join("  ");
      expect(diagnosticInferenceViolations(blob), id).toHaveLength(0);
      expect(predictionViolations(blob), id).toHaveLength(0);
    }
  });

  it("EDGE: readTogether/groupLabel carry no bare condition noun ('you have', 'diagnos')", () => {
    for (const id of NEW_IDS) {
      const r = byId.get(id)!;
      const blob = `${r.groupLabel} ${r.readTogether}`.toLowerCase();
      expect(/you have|diagnos/.test(blob), id).toBe(false);
    }
  });
});
