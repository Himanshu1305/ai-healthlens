import { describe, it, expect } from "vitest";
import {
  UNIT_CONVERSIONS,
  UNIT_SAMPLES,
  getConversion,
  hasConversion,
  toSI,
  toConventional,
  round,
  formatBothUnits,
  sampleValues,
} from "@/lib/units";
import { isApprovedBody } from "@/lib/content/citations";
import { PARAMETER_PAGES } from "@/content/parameters/data";

describe("Phase 2 — unit conversion (positive)", () => {
  it("round-trips to 3 decimal places for every mapped parameter + sample", () => {
    for (const [canonical, conv] of Object.entries(UNIT_CONVERSIONS)) {
      const samples = UNIT_SAMPLES[canonical] ?? [1, 10, 100];
      for (const v of samples) {
        const si = toSI(v, conv)!;
        const back = toConventional(si, conv)!;
        expect(round(back, 3), `${canonical} @ ${v}`).toBe(round(v, 3));
      }
    }
  });

  it("known conversions compute correctly", () => {
    // glucose 100 mg/dL ≈ 5.6 mmol/L
    expect(round(toSI(100, getConversion("Fasting Glucose")!)!, 1)).toBe(5.6);
    // total cholesterol 200 mg/dL ≈ 5.2 mmol/L
    expect(round(toSI(200, getConversion("Total Cholesterol")!)!, 1)).toBe(5.2);
    // creatinine 1.0 mg/dL ≈ 88.4 µmol/L
    expect(round(toSI(1.0, getConversion("Creatinine")!)!, 1)).toBe(88.4);
    // vitamin D 30 ng/mL ≈ 74.9 nmol/L
    expect(round(toSI(30, getConversion("Vitamin D (25-OH)")!)!, 1)).toBe(74.9);
    // HbA1c 6.5% ≈ 48 mmol/mol (IFCC)
    expect(round(toSI(6.5, getConversion("HbA1c")!)!, 0)).toBe(48);
  });

  it("every conversion factor carries a recognised citation body", () => {
    for (const [canonical, conv] of Object.entries(UNIT_CONVERSIONS)) {
      expect(conv.source?.body, canonical).toBeTruthy();
      expect(isApprovedBody(conv.source.body), `${canonical}: ${conv.source.body}`).toBe(true);
    }
  });

  it("formatBothUnits renders both units inline", () => {
    expect(formatBothUnits(100, "Fasting Glucose")).toBe("100 mg/dL (5.6 mmol/L)");
    expect(formatBothUnits(200, "Total Cholesterol")).toBe("200 mg/dL (5.2 mmol/L)");
  });
});

describe("Phase 2 — unit conversion (negative)", () => {
  it("parameters with no SI equivalent (ratios, %, counts) have no conversion", () => {
    for (const name of ["TSH", "WBC", "Platelet Count", "Hemoglobin"]) {
      expect(hasConversion(name), name).toBe(false);
      expect(getConversion(name)).toBeNull();
    }
  });

  it("converting a null/absent/NaN value returns null and never throws", () => {
    const conv = getConversion("Fasting Glucose")!;
    expect(toSI(null, conv)).toBeNull();
    expect(toSI(undefined, conv)).toBeNull();
    expect(toSI(Number.NaN, conv)).toBeNull();
    expect(toConventional(null, conv)).toBeNull();
    expect(formatBothUnits(100, "TSH")).toBe("");
  });
});

describe("Phase 2 — unit conversion (edge)", () => {
  it("every convertible parameter has non-empty sample values inside its unit", () => {
    for (const canonical of Object.keys(UNIT_CONVERSIONS)) {
      expect(sampleValues(canonical).length, canonical).toBeGreaterThan(0);
    }
  });

  it("zero converts consistently (intercept-aware)", () => {
    const gluc = getConversion("Fasting Glucose")!;
    expect(toSI(0, gluc)).toBe(0);
    const hba1c = getConversion("HbA1c")!;
    // affine: 0% → intercept
    expect(toSI(0, hba1c)).toBeCloseTo(-23.5, 5);
    // round-trip still holds
    expect(round(toConventional(toSI(6.5, hba1c)!, hba1c)!, 3)).toBe(6.5);
  });

  it("every convertible parameter exists in the catalog", () => {
    const canon = new Set(PARAMETER_PAGES.map((p) => p.canonical));
    for (const c of Object.keys(UNIT_CONVERSIONS)) expect(canon.has(c), c).toBe(true);
  });
});
