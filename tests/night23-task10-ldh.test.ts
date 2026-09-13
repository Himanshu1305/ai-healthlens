import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

describe("Task 10 — LDH", () => {
  const ldh = getParameterPageByCanonical("LDH")!;
  it("POSITIVE: renders; primary liver, secondary inflammation + cancer-markers", () => {
    expect(ldh.answerBlock?.trim().length).toBeGreaterThan(0);
    expect(ldh.primarySystem).toBe("liver");
    expect(ldh.secondarySystems).toEqual(expect.arrayContaining(["inflammation-immunity", "cancer-markers"]));
  });
  it("POSITIVE: cannotTellYou leads with non-specific tissue damage + benign causes", () => {
    expect(ldh.cannotTellYou).toMatch(/cells somewhere are being damaged/i);
    expect(ldh.cannotTellYou).toMatch(/viral infection|haemolysis|muscle/i);
  });
  it("NEGATIVE + T2 GATE: no diagnosis/prediction in surfaced strings", () => {
    for (const s of [ldh.answerBlock ?? "", ldh.purpose ?? "", ldh.cannotTellYou ?? ""]) {
      if (!s) continue;
      expect(diagnosticInferenceViolations(s)).toEqual([]);
      expect(predictionViolations(s)).toEqual([]);
    }
  });
});
