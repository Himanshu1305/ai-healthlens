import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";

const IRON = ["Serum Iron", "TIBC", "Transferrin Saturation"];
describe("Task 11 — iron panel cluster", () => {
  it("POSITIVE: the three render; primary blood-haemoglobin, secondary vitamins-minerals", () => {
    for (const c of IRON) {
      const p = getParameterPageByCanonical(c)!;
      expect(p.primarySystem).toBe("blood-haemoglobin");
      expect(p.secondarySystems).toContain("vitamins-minerals");
    }
  });
  it("POSITIVE: all three link each other AND Ferritin as a cluster", () => {
    for (const c of IRON) {
      const rel = getParameterPageByCanonical(c)!.relatedParameterCanonicals;
      expect(rel, c).toContain("Ferritin");
      for (const other of IRON) if (other !== c) expect(rel, `${c}->${other}`).toContain(other);
    }
    expect(getParameterPageByCanonical("Ferritin")!.relatedParameterCanonicals).toContain("Serum Iron");
  });
  it("POSITIVE: Transferrin Saturation notes it is calculated from serum iron + TIBC", () => {
    expect(getParameterPageByCanonical("Transferrin Saturation")!.cannotTellYou).toMatch(/calculated/i);
  });
});
