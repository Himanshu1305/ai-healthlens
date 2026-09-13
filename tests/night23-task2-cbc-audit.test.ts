/**
 * tests/night23-task2-cbc-audit.test.ts — NIGHT23 Task 2. The integrity guard:
 * every alias in aliases.ts must resolve to a REAL canonical parameter (no alias
 * may point at a non-existent slug/canonical).
 */
import { describe, it, expect } from "vitest";
import { ALIAS_TO_CANONICAL } from "@/lib/parameters/aliases";
import { PARAMETER_PAGES } from "@/content/parameters/data";

describe("Task 2 — CBC audit: alias integrity", () => {
  it("NEGATIVE: no alias maps to a non-existent canonical", () => {
    const canonicals = new Set(PARAMETER_PAGES.map((p) => p.canonical));
    const orphans: string[] = [];
    for (const [alias, canonical] of ALIAS_TO_CANONICAL) {
      if (!canonicals.has(canonical)) orphans.push(`${alias} → ${canonical}`);
    }
    expect(orphans).toEqual([]);
  });

  it("POSITIVE: the CBC params classified EXISTS are present", () => {
    const canonicals = new Set(PARAMETER_PAGES.map((p) => p.canonical));
    for (const c of ["WBC", "Hematocrit (PCV)", "Absolute Neutrophil Count", "Absolute Lymphocyte Count", "MCV", "MCH", "MCHC", "RDW", "PDW", "MPV", "ESR", "Reticulocyte Count"]) {
      expect(canonicals.has(c), c).toBe(true);
    }
  });
});
