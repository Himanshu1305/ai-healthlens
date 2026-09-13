import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";

describe("Task 12 — Folate", () => {
  const folate = getParameterPageByCanonical("Folate")!;
  it("POSITIVE: primary vitamins-minerals, secondary blood-haemoglobin; links B12", () => {
    expect(folate.primarySystem).toBe("vitamins-minerals");
    expect(folate.secondarySystems).toContain("blood-haemoglobin");
    expect(folate.relatedParameterCanonicals).toContain("Vitamin B12");
  });
  it("POSITIVE: cannotTellYou requires the B12 result for interpretation", () => {
    expect(folate.cannotTellYou).toMatch(/B12/);
    expect(folate.cannotTellYou).toMatch(/identical anaemia/i);
  });
  it("POSITIVE: B12 links back to Folate", () => {
    expect(getParameterPageByCanonical("Vitamin B12")!.relatedParameterCanonicals).toContain("Folate");
  });
});
