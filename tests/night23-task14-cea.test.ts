import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { medicalTest } from "@/lib/seo/jsonld";
import { robotsFor } from "@/lib/parameters/review-pending";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

describe("Task 14 — CEA (Group D)", () => {
  const cea = getParameterPageByCanonical("CEA")!;
  it("POSITIVE: renders; isTumourMarker; reviewPending → noindex", () => {
    expect(cea.isTumourMarker).toBe(true);
    expect(cea.reviewPending).toBe(true);
    expect(robotsFor(cea)).toEqual({ index: false, follow: true });
  });
  it("POSITIVE: Rule 1/2 — cannotTellYou (non-specificity) + benign causes present", () => {
    expect(cea.cannotTellYou).toBeTruthy();
    expect((cea.benignCauses ?? []).length).toBeGreaterThan(0);
    // benign causes mention smoking (the named CEA benign cause)
    expect((cea.benignCauses ?? []).some((b) => /smok/i.test(b.cause))).toBe(true);
  });
  it("POSITIVE: MedicalTest schema uses the standing normalRange (never a number)", () => {
    const mt = medicalTest({ name: "CEA" }) as Record<string, unknown>;
    expect(mt["@type"]).toBe("MedicalTest");
    expect(mt.normalRange).toMatch(/varies by laboratory/i);
    expect(mt.usedToDiagnose).toEqual([]);
  });
  it("NEGATIVE + T2 GATE: no sentence implies the patient has cancer / predicts", () => {
    const strings = [cea.answerBlock ?? "", cea.whatItIs, cea.purpose ?? "", cea.cannotTellYou ?? "",
      ...(cea.benignCauses ?? []).map((b) => b.cause), ...(cea.seriousCauses ?? []).map((b) => b.cause)];
    let checked = 0;
    for (const s of strings) { if (!s) continue; checked++;
      expect(diagnosticInferenceViolations(s)).toEqual([]);
      expect(predictionViolations(s)).toEqual([]);
      expect(/you have cancer|indicates cancer/i.test(s)).toBe(false);
    }
    expect(checked).toBeGreaterThanOrEqual(8); // count checked + passed, per Rule 5
  });
  it("the page renders the lab-comparability standing block + MedicalTest node", () => {
    const src = readFileSync(join(process.cwd(), "app/parameters/[slug]/page.tsx"), "utf8");
    expect(src).toMatch(/data-testid="lab-comparability"/);
    expect(src).toMatch(/not directly comparable between different/);
    expect(src).toMatch(/medicalTest\(\{ name: p\.canonical/);
  });
});
