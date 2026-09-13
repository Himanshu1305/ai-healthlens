/**
 * tests/night1-task13-bands.test.ts — NIGHT1B Task 13. Wire the published
 * VALUE_BANDS scale (KDIGO eGFR, ADA fasting glucose) onto the card + PDF, and
 * audit every band label across all six banded parameters for T2 safety.
 *
 * T2 CONSTRAINT (highest risk in the session): a band label may name the published
 * RANGE/category, but must never ASSERT the person has a condition. Verified on the
 * literal label strings + the synthesis-safety checkers.
 */
import { describe, it, expect } from "vitest";
import { valueBandScale } from "@/lib/results/value-band-scale";
import { VALUE_BANDS } from "@/content/parameters/value-bands";
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

describe("Task 13 — eGFR band placement (KDIGO [low,high))", () => {
  const band = (v: number) => {
    const s = valueBandScale("eGFR", v)!;
    return s.bands[s.activeIndex]?.label;
  };
  it("POSITIVE + EDGE: every KDIGO boundary lands in the correct band", () => {
    expect(band(92)).toMatch(/G1/); // ≥90 normal
    expect(band(90)).toMatch(/G1/); // exactly 90 → G1
    expect(band(89)).toMatch(/G2/);
    expect(band(60)).toMatch(/G2/); // exactly 60 → G2
    expect(band(59)).toMatch(/G3a/);
    expect(band(45)).toMatch(/G3a/);
    expect(band(44)).toMatch(/G3b/);
    expect(band(30)).toMatch(/G3b/);
    expect(band(29)).toMatch(/G4/);
    expect(band(15)).toMatch(/G4/);
    expect(band(14)).toMatch(/G5/);
  });
  it("EDGE: 0 lands in the lowest band; far-above stays G1; source is KDIGO", () => {
    expect(band(0)).toMatch(/G5/);
    expect(band(9999)).toMatch(/G1/);
    expect(valueBandScale("eGFR", 50)!.source).toBe("KDIGO");
  });
});

describe("Task 13 — fasting glucose band placement (ADA)", () => {
  const band = (v: number) => {
    const s = valueBandScale("Fasting Glucose", v)!;
    return s.bands[s.activeIndex]?.label;
  };
  it("POSITIVE + EDGE: ADA boundaries 99/100/125/126", () => {
    expect(band(99)).toMatch(/Normal/);
    expect(band(100)).toMatch(/Prediabetes/);
    expect(band(125)).toMatch(/Prediabetes/);
    expect(band(126)).toMatch(/Diabetes/);
    expect(valueBandScale("Fasting Glucose", 110)!.source).toBe("ADA");
  });
});

describe("Task 13 — NEGATIVE guards", () => {
  it("a parameter with no VALUE_BANDS returns null (not banded)", () => {
    expect(valueBandScale("Sodium", 140)).toBeNull();
    expect(valueBandScale("Totally Fake XYZ", 1)).toBeNull();
  });
  it("a non-finite value is never banded", () => {
    expect(valueBandScale("eGFR", NaN)).toBeNull();
    expect(valueBandScale("eGFR", Infinity)).toBeNull();
  });
  it("negative value lands in the lowest band without crashing", () => {
    const s = valueBandScale("eGFR", -5)!;
    expect(s.bands[s.activeIndex].label).toMatch(/G5/);
  });
});

describe("Task 13 — T2 LABEL AUDIT (all six banded parameters)", () => {
  const BANDED = ["HbA1c", "Fasting Glucose", "eGFR", "LDL Cholesterol", "Vitamin D (25-OH)", "Triglycerides"];
  // No label may assert the reader HAS a condition. Range/category nouns are allowed.
  const FORBIDDEN = /\byou (have|are)\b|\bdiagnos|\byour (diabetes|disease|failure)\b/i;

  it("every band label names a range/category, never 'you have X'", () => {
    let checked = 0;
    for (const key of BANDED) {
      for (const set of VALUE_BANDS[key] ?? []) {
        for (const b of set.bands) {
          checked++;
          expect(FORBIDDEN.test(b.label), `${key}: "${b.label}"`).toBe(false);
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(20); // all six parameters' labels audited
  });

  it("every band label passes diagnosticInferenceViolations + predictionViolations", () => {
    for (const key of BANDED) {
      for (const set of VALUE_BANDS[key] ?? []) {
        for (const b of set.bands) {
          expect(diagnosticInferenceViolations(b.label), `${key}:${b.label}`).toEqual([]);
          expect(predictionViolations(b.label), `${key}:${b.label}`).toEqual([]);
        }
      }
    }
  });

  it("the lab-printed HbA1c named bands still parse + place correctly (open-item check)", () => {
    const bands = parseDisplayBands("Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5");
    expect(bands.map((b) => b.label)).toEqual(["Normal", "Prediabetes", "Diabetes"]);
    expect(bandIndexForValue(bands, 6.9)).toBe(2);
  });
});
