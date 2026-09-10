/**
 * tests/session3-borderline.test.ts — Session 3 Task 5. The borderline context
 * note: only on borderline flags, medically accurate (CLSI 95% reference
 * interval), and T2-clean.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { BORDERLINE_CONTEXT, isBorderline } from "@/lib/results/borderline";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Task 5 — borderline context note", () => {
  it("isBorderline is true only for borderline flags", () => {
    expect(isBorderline("borderline_low")).toBe(true);
    expect(isBorderline("borderline_high")).toBe(true);
    for (const f of ["high", "low", "critical_high", "critical_low", "normal", "unparsed"]) {
      expect(isBorderline(f), f).toBe(false);
    }
  });

  it("the note states the 95% reference-interval fact and is T2-clean", () => {
    expect(BORDERLINE_CONTEXT).toContain("95% of healthy people");
    expect(BORDERLINE_CONTEXT.toLowerCase()).not.toContain("you have");
    expect(diagnosticInferenceViolations(BORDERLINE_CONTEXT)).toHaveLength(0);
    expect(predictionViolations(BORDERLINE_CONTEXT)).toHaveLength(0);
  });

  it("the parameter card renders the note only when the flag is borderline", () => {
    const src = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");
    expect(src).toContain('data-testid="borderline-context"');
    expect(src).toMatch(/isBorderline\(p\.flag\)\s*&&/);
  });

  it("the doctor PDF renders the borderline note for borderline parameters", () => {
    const src = readFileSync(join(root, "lib/pdf/doctor-summary-pdf.ts"), "utf8");
    expect(src).toMatch(/flagged\.some\(\(p\) => isBorderline\(p\.flag\)\)/);
    expect(src).toContain("BORDERLINE_CONTEXT");
  });
});
