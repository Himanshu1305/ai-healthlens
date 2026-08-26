/**
 * tests/fix-dictionary.test.ts — PHASE 3: dictionary synonym coverage.
 *
 * The DB dictionary is seeded from lib/parameters/dictionary-seed.ts (every
 * parameter page + its aka + the raw names Indian labs print). These tests build
 * a mock supabase from that exact seed and assert canonicalize resolves the raw
 * names the failing report printed.
 */
import { describe, it, expect } from "vitest";
import { DICTIONARY_SEED } from "@/lib/parameters/dictionary-seed";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";
import type { CandidateRow } from "@/lib/types";

// --- build a mock supabase whose dictionary IS the real seed -----------------
const parameters = DICTIONARY_SEED.map((p, i) => ({
  id: `p${i}`,
  canonical_name: p.canonical_name,
  display_name: p.display_name,
  category: p.category,
  canonical_unit: p.canonical_unit,
}));
const idByCanon = new Map(parameters.map((p) => [p.canonical_name, p.id]));
const parameter_synonyms = DICTIONARY_SEED.flatMap((p) =>
  p.synonyms.map((s) => ({ parameter_id: idByCanon.get(p.canonical_name), synonym: s })),
);
const DATA: Record<string, unknown[]> = {
  parameters,
  parameter_synonyms,
  reference_ranges: [],
  unit_conversions: [],
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb: any = {
  from: (t: string) => ({ select: () => Promise.resolve({ data: DATA[t] ?? [], error: null }) }),
};

function row(rawName: string): CandidateRow {
  return {
    rawName,
    rawValue: "1",
    unit: "",
    confidence: 0.9,
    sourceLocation: "t",
    qualityFlags: [],
  };
}
async function resolve(rawName: string) {
  const [m] = await canonicalizeRows([row(rawName)], sb, "IN");
  return m;
}

// The raw-name → canonical mapping the prompt requires.
const MAPPINGS: Array<[string, string]> = [
  ["RBC COUNT", "RBC"],
  ["Total Leucocyte Count", "WBC"],
  ["TLC", "WBC"],
  ["Cholesterol - HDL", "HDL Cholesterol"],
  ["Cholesterol - LDL", "LDL Cholesterol"],
  ["Cholesterol VLDL", "VLDL Cholesterol"],
  ["Cholesterol - VLDL", "VLDL Cholesterol"],
  ["Cholesterol - Total", "Total Cholesterol"],
  ["Calcium - Serum", "Calcium"],
  ["Serum Calcium", "Calcium"],
  ["Creatinine - Serum", "Creatinine"],
  ["Serum Creatinine", "Creatinine"],
  ["Mean Platelet Volume", "MPV"],
  ["Hematocrit", "Hematocrit (PCV)"],
  ["Haematocrit", "Hematocrit (PCV)"],
  ["PCV", "Hematocrit (PCV)"],
  ["RDW-CV", "RDW"],
  ["RDW CV", "RDW"],
  ["Absolute Neutrophil Count", "Absolute Neutrophil Count"],
  ["ANC", "Absolute Neutrophil Count"],
  ["Absolute Lymphocyte Count", "Absolute Lymphocyte Count"],
  ["ALC", "Absolute Lymphocyte Count"],
  ["Absolute Monocyte Count", "Absolute Monocyte Count"],
  ["Absolute Eosinophil Count", "Absolute Eosinophil Count"],
  ["Absolute Basophil Count", "Absolute Basophil Count"],
  ["Hemoglobin A1c", "HbA1c"],
  ["HbA1C", "HbA1c"],
  ["Glycated Hemoglobin", "HbA1c"],
  ["Vitamin B12", "Vitamin B12"],
  ["Vit B12", "Vitamin B12"],
  ["Cobalamin", "Vitamin B12"],
  ["MCV", "MCV"],
  ["MCH", "MCH"],
  ["MCHC", "MCHC"],
  ["Neutrophils", "Neutrophils"],
  ["Lymphocytes", "Lymphocytes"],
  ["Monocytes", "Monocytes"],
  ["Eosinophils", "Eosinophils"],
  ["Basophils", "Basophils"],
  ["Platelet Count", "Platelet Count"],
  ["Triglycerides", "Triglycerides"],
];

describe("PHASE 3 positive — every Indian-lab raw name resolves correctly", () => {
  for (const [raw, canonical] of MAPPINGS) {
    it(`"${raw}" → ${canonical}`, async () => {
      const m = await resolve(raw);
      expect(m.parameterId).not.toBeNull();
      expect(m.canonicalName).toBe(canonical);
    });
  }

  it("matching is case-insensitive", async () => {
    expect((await resolve("cholesterol - hdl")).canonicalName).toBe("HDL Cholesterol");
    expect((await resolve("CALCIUM - SERUM")).canonicalName).toBe("Calcium");
  });

  it("matching tolerates extra whitespace and hyphen/space variation", async () => {
    for (const v of ["Cholesterol - HDL", "Cholesterol-HDL", "cholesterol   hdl"]) {
      expect((await resolve(v)).canonicalName).toBe("HDL Cholesterol");
    }
  });
});

describe("PHASE 3 negative", () => {
  it('"Cholesterol - HDL" does NOT resolve to LDL Cholesterol', async () => {
    const m = await resolve("Cholesterol - HDL");
    expect(m.canonicalName).toBe("HDL Cholesterol");
    expect(m.canonicalName).not.toBe("LDL Cholesterol");
  });

  it('an unknown name like "XYZ Marker" still returns no match (fallback works)', async () => {
    const m = await resolve("XYZ Marker");
    expect(m.parameterId).toBeNull();
    expect(m.matchMethod).toBe("unmatched");
  });

  it("a synonym is never mapped to two different canonical parameters", () => {
    const norm = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const byKey = new Map<string, Set<string>>();
    for (const p of DICTIONARY_SEED) {
      for (const s of p.synonyms) {
        const k = norm(s);
        const set = byKey.get(k) ?? new Set<string>();
        set.add(p.display_name);
        byKey.set(k, set);
      }
    }
    const collisions = [...byKey].filter(([, v]) => v.size > 1);
    expect(collisions).toEqual([]);
  });

  it("canonical_name is unique across the seed", () => {
    const names = DICTIONARY_SEED.map((p) => p.canonical_name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("PHASE 3 edge cases", () => {
  it("a specific name resolves to the more specific match, not the generic parent", async () => {
    // "Cholesterol - HDL" must NOT collapse to Total Cholesterol.
    expect((await resolve("Cholesterol - HDL")).canonicalName).toBe("HDL Cholesterol");
    expect((await resolve("Cholesterol - LDL")).canonicalName).toBe("LDL Cholesterol");
  });

  it("a name with a trailing colon or asterisk still matches", async () => {
    expect((await resolve("Triglycerides:")).canonicalName).toBe("Triglycerides");
    expect((await resolve("MCV*")).canonicalName).toBe("MCV");
  });

  it("the failing report's 32 raw names now match ≥ 28 of 32", async () => {
    const RAW32 = [
      "Hemoglobin", "RBC COUNT", "Total Leucocyte Count", "Platelet Count",
      "Hematocrit", "MCV", "MCH", "MCHC", "RDW-CV", "Neutrophils", "Lymphocytes",
      "Monocytes", "Eosinophils", "Basophils", "Mean Platelet Volume",
      "Absolute Neutrophil Count", "Absolute Lymphocyte Count",
      "Absolute Monocyte Count", "Absolute Eosinophil Count",
      "Absolute Basophil Count", "Cholesterol - Total", "Cholesterol - HDL",
      "Cholesterol - LDL", "Cholesterol VLDL", "Triglycerides", "Calcium - Serum",
      "Creatinine - Serum", "Hemoglobin A1c", "Fasting Glucose", "Vitamin B12",
      "Vitamin D (25-OH)", "TSH",
    ];
    const matches = await canonicalizeRows(RAW32.map(row), sb, "IN");
    const matched = matches.filter((m) => m.parameterId !== null).length;
    expect(matched).toBeGreaterThanOrEqual(28);
    expect(RAW32).toHaveLength(32);
  });
});
