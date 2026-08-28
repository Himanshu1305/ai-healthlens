/**
 * tests/synthesis-safety.test.ts — the T2 line detectors (Phase 0.4).
 *
 * The verifier, the deterministic summary builder, and the analysis-v3 validator
 * all share these predicates, so they are unit-tested directly.
 */
import { describe, it, expect } from "vitest";
import {
  diagnosticInferenceViolations,
  predictionViolations,
  hasCitationMarker,
  synthesisSafetyViolations,
} from "@/lib/content/synthesis-safety";

describe("diagnosticInferenceViolations (T2)", () => {
  it("flags a condition named as an inference from values", () => {
    expect(diagnosticInferenceViolations("This pattern suggests metabolic syndrome.")).toHaveLength(1);
    expect(diagnosticInferenceViolations("These results indicate insulin resistance.")).toHaveLength(1);
    expect(diagnosticInferenceViolations("consistent with hypothyroidism")).toHaveLength(1);
    expect(diagnosticInferenceViolations("this points to early diabetes")).toHaveLength(1);
    expect(diagnosticInferenceViolations("these are signs of anaemia")).toHaveLength(1);
  });

  it("permits describing what a doctor reads together (no condition named)", () => {
    expect(
      diagnosticInferenceViolations(
        "Doctors usually read the lipid markers together, because the balance between them matters more than either number alone.",
      ),
    ).toHaveLength(0);
    expect(diagnosticInferenceViolations("Your LDL is above your lab's range and your HDL is below it.")).toHaveLength(0);
  });

  it("does not fire when an inference verb has no nearby condition noun", () => {
    expect(diagnosticInferenceViolations("This suggests you talk to your doctor.")).toHaveLength(0);
    expect(diagnosticInferenceViolations("Iron helps your blood carry oxygen.")).toHaveLength(0);
  });
});

describe("predictionViolations (T3)", () => {
  it("flags predictions about the reader", () => {
    expect(predictionViolations("Over time you will develop a problem.").length).toBeGreaterThan(0);
    expect(predictionViolations("This will cause harm.").length).toBeGreaterThan(0);
  });
  it("permits mechanism statements", () => {
    expect(predictionViolations("Low iron means your blood carries less oxygen.")).toHaveLength(0);
  });
});

describe("hasCitationMarker / synthesisSafetyViolations", () => {
  it("detects a citation marker", () => {
    expect(hasCitationMarker("read together [NCEP ATP III].")).toBe(true);
    expect(hasCitationMarker("read together.")).toBe(false);
  });
  it("requires a citation when asked (T7)", () => {
    expect(synthesisSafetyViolations("A cross-parameter statement.", { requireCitation: true })).toContain(
      "cross-parameter statement has no [citation] (T7)",
    );
    expect(
      synthesisSafetyViolations("A cross-parameter statement [ADA].", { requireCitation: true }),
    ).toHaveLength(0);
  });
});
