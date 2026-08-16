/**
 * lib/units.ts — conventional ↔ SI unit conversion for lab parameters (Day 8).
 *
 * Indian reports mostly print conventional units (mg/dL, ng/mL); global readers
 * often want SI (mmol/L, nmol/L). This is a DISPLAY layer only — the canonical
 * stored value never changes.
 *
 * Model: SI = conventional * factor + intercept. Most conversions are a pure
 * molar-mass factor (intercept 0); HbA1c (DCCT% → IFCC mmol/mol) is affine.
 * Every factor carries a citation (T3) — CLSI harmonisation practice, or IFCC
 * for the HbA1c master equation. Pure + exhaustively tested.
 */
import type { CitationRef } from "@/content/parameters/types";

const CLSI: CitationRef = {
  body: "CLSI",
  detail: "CLSI C28/harmonised SI conversion factors (molar mass basis)",
  year: "2010",
};
const IFCC: CitationRef = {
  body: "IFCC",
  detail: "IFCC-DCCT HbA1c master equation (mmol/mol = 10.929 × DCCT% − 23.5)",
  year: "2007",
};

export interface UnitConversion {
  /** Conventional unit as printed on Indian reports. */
  conventional: string;
  /** SI unit. */
  si: string;
  /** SI = conventional * factor + intercept. */
  factor: number;
  intercept: number;
  /** Decimals to show for the SI value. */
  siPrecision: number;
  /** Decimals to show for the conventional value (round-trip display). */
  conventionalPrecision: number;
  source: CitationRef;
}

/** Keyed by parameter canonical name. Only parameters with a real conversion. */
export const UNIT_CONVERSIONS: Record<string, UnitConversion> = {
  // Glucose family: mg/dL → mmol/L (÷18.0182).
  ...glucose("Fasting Glucose"),
  ...glucose("Random Glucose"),
  ...glucose("Postprandial Glucose"),
  // Cholesterol family: mg/dL → mmol/L (÷38.67).
  ...chol("Total Cholesterol"),
  ...chol("LDL Cholesterol"),
  ...chol("HDL Cholesterol"),
  ...chol("VLDL Cholesterol"),
  ...chol("Non-HDL Cholesterol"),
  // Triglycerides: mg/dL → mmol/L (÷88.57).
  Triglycerides: mk("mg/dL", "mmol/L", 1 / 88.57, 0, 2, 0, CLSI),
  // Creatinine: mg/dL → µmol/L (×88.4).
  Creatinine: mk("mg/dL", "µmol/L", 88.42, 0, 0, 2, CLSI),
  // Bilirubin family: mg/dL → µmol/L (×17.104).
  ...bili("Total Bilirubin"),
  ...bili("Direct Bilirubin"),
  ...bili("Indirect Bilirubin"),
  // Calcium: mg/dL → mmol/L (×0.2495).
  Calcium: mk("mg/dL", "mmol/L", 0.2495, 0, 2, 1, CLSI),
  // Urea: mg/dL → mmol/L (÷6.006).
  Urea: mk("mg/dL", "mmol/L", 1 / 6.006, 0, 2, 0, CLSI),
  // Uric acid: mg/dL → µmol/L (×59.48).
  "Uric Acid": mk("mg/dL", "µmol/L", 59.48, 0, 0, 1, CLSI),
  // Vitamin D (25-OH): ng/mL → nmol/L (×2.496).
  "Vitamin D (25-OH)": mk("ng/mL", "nmol/L", 2.496, 0, 0, 1, CLSI),
  // Vitamin B12: pg/mL → pmol/L (×0.738).
  "Vitamin B12": mk("pg/mL", "pmol/L", 0.738, 0, 0, 0, CLSI),
  // Phosphorus: mg/dL → mmol/L (×0.3229).
  Phosphorus: mk("mg/dL", "mmol/L", 0.3229, 0, 2, 1, CLSI),
  // Magnesium: mg/dL → mmol/L (×0.4114).
  Magnesium: mk("mg/dL", "mmol/L", 0.4114, 0, 2, 1, CLSI),
  // HbA1c: DCCT % → IFCC mmol/mol (affine).
  HbA1c: mk("%", "mmol/mol", 10.929, -23.5, 0, 1, IFCC),
};

function mk(
  conventional: string,
  si: string,
  factor: number,
  intercept: number,
  siPrecision: number,
  conventionalPrecision: number,
  source: CitationRef,
): UnitConversion {
  return { conventional, si, factor, intercept, siPrecision, conventionalPrecision, source };
}

function glucose(name: string): Record<string, UnitConversion> {
  // glucose molar mass 180.156 g/mol → mg/dL ÷ 18.0156 = mmol/L
  return { [name]: mk("mg/dL", "mmol/L", 1 / 18.0156, 0, 1, 0, CLSI) };
}
function chol(name: string): Record<string, UnitConversion> {
  return { [name]: mk("mg/dL", "mmol/L", 1 / 38.67, 0, 1, 0, CLSI) };
}
function bili(name: string): Record<string, UnitConversion> {
  return { [name]: mk("mg/dL", "µmol/L", 17.104, 0, 1, 2, CLSI) };
}

/** Representative conventional values shown in the converter card (display only). */
export const UNIT_SAMPLES: Record<string, number[]> = {
  "Fasting Glucose": [70, 100, 126, 180],
  "Random Glucose": [90, 140, 200, 250],
  "Postprandial Glucose": [110, 140, 200, 250],
  "Total Cholesterol": [150, 200, 240, 280],
  "LDL Cholesterol": [80, 100, 130, 160, 190],
  "HDL Cholesterol": [35, 40, 50, 60],
  "VLDL Cholesterol": [10, 20, 30, 40],
  "Non-HDL Cholesterol": [100, 130, 160, 190],
  Triglycerides: [100, 150, 200, 500],
  Creatinine: [0.6, 0.9, 1.2, 1.5],
  "Total Bilirubin": [0.5, 1.0, 1.2, 2.0],
  "Direct Bilirubin": [0.1, 0.3, 0.5, 1.0],
  "Indirect Bilirubin": [0.3, 0.6, 1.0, 1.5],
  Calcium: [8.5, 9.5, 10.0, 10.5],
  Urea: [15, 25, 40, 50],
  "Uric Acid": [4.0, 6.0, 7.0, 8.0],
  "Vitamin D (25-OH)": [10, 20, 30, 50],
  "Vitamin B12": [200, 300, 500, 900],
  Phosphorus: [2.5, 3.5, 4.5, 5.0],
  Magnesium: [1.7, 2.0, 2.2, 2.4],
  HbA1c: [5.0, 5.7, 6.5, 8.0],
};

export function sampleValues(canonical: string): number[] {
  return UNIT_SAMPLES[canonical] ?? [];
}

export function hasConversion(canonical: string): boolean {
  return canonical in UNIT_CONVERSIONS;
}

export function getConversion(canonical: string): UnitConversion | null {
  return UNIT_CONVERSIONS[canonical] ?? null;
}

/** Conventional → SI. Returns null for a null/non-finite input (never throws). */
export function toSI(value: number | null | undefined, conv: UnitConversion): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return value * conv.factor + conv.intercept;
}

/** SI → conventional (exact inverse of toSI). */
export function toConventional(value: number | null | undefined, conv: UnitConversion): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return (value - conv.intercept) / conv.factor;
}

export function round(value: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/** "100 mg/dL (5.6 mmol/L)" — both units inline. Empty string if not convertible. */
export function formatBothUnits(value: number, canonical: string): string {
  const conv = getConversion(canonical);
  if (!conv) return "";
  const si = toSI(value, conv);
  if (si === null) return "";
  const conv0 = round(value, conv.conventionalPrecision);
  const si0 = round(si, conv.siPrecision);
  return `${conv0} ${conv.conventional} (${si0} ${conv.si})`;
}
