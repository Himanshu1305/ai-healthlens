/**
 * tests/night1-task1-aliases.test.ts — NIGHT1 Task 1 (parameter alias
 * canonicalization). POSITIVE / NEGATIVE / EDGE per the mandatory protocol.
 */
import { describe, it, expect } from "vitest";
import { resolveAlias, normalizeAlias, ALIAS_TO_CANONICAL, CROSS_REFERENCES } from "@/lib/parameters/aliases";

describe("Task 1 — parameter alias canonicalization", () => {
  it("POSITIVE: each alias resolves to its canonical parameter", () => {
    const cases: Array<[string, string]> = [
      ["SGOT (Aspartate Aminotransferase)", "AST (SGOT)"],
      ["SGOT", "AST (SGOT)"],
      ["SGPT (Alanine Transaminase)", "ALT (SGPT)"],
      ["Glomerular Filtration Rate (estimated)", "eGFR"],
      ["Thyroid Stimulating Hormone - Ultrasensitive", "TSH"],
      ["S. Creatinine", "Creatinine"],
      ["Serum Creatinine", "Creatinine"],
      ["Creat.", "Creatinine"],
      ["Blood Urea", "Urea"],
      ["Bilirubin - Total", "Total Bilirubin"],
      ["Bilirubin - Direct", "Direct Bilirubin"],
      ["Bilirubin - Indirect", "Indirect Bilirubin"],
    ];
    for (const [raw, canonical] of cases) expect(resolveAlias(raw), raw).toBe(canonical);
  });

  it("POSITIVE: every entry in the map resolves to itself via its normalized key", () => {
    for (const [key, canonical] of ALIAS_TO_CANONICAL) {
      expect(normalizeAlias(key)).toBe(key); // keys are already normalized
      expect(canonical.length).toBeGreaterThan(0);
    }
  });

  it("NEGATIVE: BUN and Urea are distinct — neither aliases to the other", () => {
    // BUN has NO alias entry → passes through unresolved (logged, not force-matched).
    expect(resolveAlias("BUN")).toBeNull();
    expect(resolveAlias("Blood Urea Nitrogen")).toBeNull();
    expect(resolveAlias("S. BUN")).toBeNull();
    // Urea resolves to Urea, never to a BUN canonical.
    expect(resolveAlias("Urea")).toBe("Urea");
    expect(resolveAlias("Blood Urea")).toBe("Urea");
    // The distinctness is recorded as a cross-reference, not an alias.
    expect(CROSS_REFERENCES["BUN"]).toContain("Urea");
    expect(CROSS_REFERENCES["Urea"]).toContain("BUN");
  });

  it("NEGATIVE: bilirubin subtypes never collapse into one another", () => {
    expect(resolveAlias("Bilirubin - Direct")).not.toBe("Total Bilirubin");
    expect(resolveAlias("Bilirubin - Indirect")).not.toBe("Total Bilirubin");
    expect(resolveAlias("Direct Bilirubin")).toBe("Direct Bilirubin");
    expect(CROSS_REFERENCES["Total Bilirubin"]).toEqual(
      expect.arrayContaining(["Direct Bilirubin", "Indirect Bilirubin"]),
    );
  });

  it("NEGATIVE: an unknown string passes through unchanged (null), not force-matched", () => {
    expect(resolveAlias("Some Novel Marker XYZ")).toBeNull();
    expect(resolveAlias("CA 50 Novel Antigen")).toBeNull(); // CA 19-9 is in the dictionary since Dec 2026
  });

  it("EDGE: empty / whitespace / case / double spaces / trailing period / parenthetical", () => {
    expect(resolveAlias("")).toBeNull();
    expect(resolveAlias("   ")).toBeNull();
    expect(resolveAlias(null)).toBeNull();
    expect(resolveAlias("  sgot  ")).toBe("AST (SGOT)"); // whitespace + case
    expect(resolveAlias("S.  Creatinine")).toBe("Creatinine"); // double space after prefix
    expect(resolveAlias("Creatinine (Enzymatic)")).toBe("Creatinine"); // trailing method
    expect(resolveAlias("TSH.")).toBe("TSH"); // trailing period
  });

  it("EDGE: a substring of a canonical name is not force-matched", () => {
    // "Urea" is a substring of "Blood Urea Nitrogen"; exact-key matching keeps them apart.
    expect(resolveAlias("Blood Urea Nitrogen")).toBeNull();
  });

  it("EDGE: Devanagari / non-latin parameter name returns null (no false alias)", () => {
    expect(resolveAlias("हीमोग्लोबिन")).toBeNull();
    expect(resolveAlias("క్రియాటినిన్")).toBeNull();
  });
});
