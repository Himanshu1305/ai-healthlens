/**
 * tests/night23-task3-cbc-aliases.test.ts — NIGHT23 Task 3 (CBC aliases).
 */
import { describe, it, expect } from "vitest";
import { resolveAlias } from "@/lib/parameters/aliases";

describe("Task 3 — CBC aliases", () => {
  it("POSITIVE: each new CBC alias resolves to the right canonical", () => {
    expect(resolveAlias("TLC")).toBe("WBC");
    expect(resolveAlias("Total Leukocyte Count (TLC)")).toBe("WBC");
    expect(resolveAlias("PCV")).toBe("Hematocrit (PCV)");
    expect(resolveAlias("Packed Cell Volume")).toBe("Hematocrit (PCV)");
    expect(resolveAlias("ANC")).toBe("Absolute Neutrophil Count");
    expect(resolveAlias("ALC")).toBe("Absolute Lymphocyte Count");
  });

  it("NEGATIVE: TLC resolves ONLY to WBC, never elsewhere; no circular reference", () => {
    expect(resolveAlias("TLC")).toBe("WBC");
    // WBC (the canonical) is not itself rewritten to an alias target.
    expect(resolveAlias("WBC")).not.toBe("TLC");
  });

  it("EDGE: all-caps / mixed case / trailing period / with S. prefix all resolve", () => {
    expect(resolveAlias("tlc")).toBe("WBC");
    expect(resolveAlias("Tlc")).toBe("WBC");
    expect(resolveAlias("TLC.")).toBe("WBC");
    expect(resolveAlias("S. TLC")).toBe("WBC");
    expect(resolveAlias("  pcv  ")).toBe("Hematocrit (PCV)");
  });
});
