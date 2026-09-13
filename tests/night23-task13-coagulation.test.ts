import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { resolveAlias } from "@/lib/parameters/aliases";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const COAG = ["PT (Prothrombin Time)", "INR", "aPTT", "D-dimer"];
describe("Task 13 — coagulation panel", () => {
  it("POSITIVE: all 4 render; primarySystem blood-haemoglobin; aliases resolve", () => {
    for (const c of COAG) expect(getParameterPageByCanonical(c)!.primarySystem).toBe("blood-haemoglobin");
    expect(resolveAlias("PT")).toBe("PT (Prothrombin Time)");
    expect(resolveAlias("APTT")).toBe("aPTT");
    expect(resolveAlias("D dimer")).toBe("D-dimer");
  });
  it("POSITIVE: PT and INR link as a cluster", () => {
    expect(getParameterPageByCanonical("PT (Prothrombin Time)")!.relatedParameterCanonicals).toContain("INR");
    expect(getParameterPageByCanonical("INR")!.relatedParameterCanonicals).toContain("PT (Prothrombin Time)");
  });
  it("NEGATIVE: the INR page does NOT state a therapeutic target for any condition", () => {
    const inr = getParameterPageByCanonical("INR")!;
    const all = [inr.answerBlock, inr.whatItIs, inr.purpose, inr.cannotTellYou, inr.highMeans, inr.lowMeans].filter(Boolean).join(" ");
    expect(inr.cannotTellYou).toMatch(/set by their own treating team/i);
    // must not state target numbers like "target INR of 2-3" / "aim for 2.5"
    expect(/target (inr )?(of )?\d/i.test(all)).toBe(false);
    expect(/aim for \d/i.test(all)).toBe(false);
  });
  it("T2 GATE: D-dimer framing (and all 4) pass both checkers", () => {
    for (const c of COAG) {
      const p = getParameterPageByCanonical(c)!;
      for (const s of [p.answerBlock ?? "", p.whatItIs, p.purpose ?? "", p.cannotTellYou ?? ""]) {
        if (!s) continue;
        expect(diagnosticInferenceViolations(s), c).toEqual([]);
        expect(predictionViolations(s), c).toEqual([]);
      }
    }
    expect(getParameterPageByCanonical("D-dimer")!.cannotTellYou).toMatch(/cannot tell you what is causing it/i);
  });
});
