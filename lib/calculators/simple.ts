/**
 * lib/calculators/simple.ts — pure, dependency-free maths for the BMI,
 * HOMA-IR, anion gap and corrected calcium calculators. Unit-tested in
 * tests/calculators-sprint2.test.ts.
 */

// ─── BMI ──────────────────────────────────────────────────────────────────

/** BMI in kg/m². Returns NaN for non-positive inputs. */
export function bmi(weightKg: number, heightCm: number): number {
  if (!(weightKg > 0) || !(heightCm > 0)) return NaN;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function feetInchesToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * 2.54;
}

export function poundsToKg(lb: number): number {
  return lb * 0.45359237;
}

export interface Band {
  key: string;
  label: string;
  range: string;
}

/**
 * Asian / Indian BMI bands (WHO Expert Consultation 2004; Misra et al.,
 * Consensus Statement for India, JAPI 2009): overweight from 23, obesity from 25.
 */
export const BMI_BANDS_ASIAN: Band[] = [
  { key: "under", label: "Underweight", range: "Below 18.5" },
  { key: "normal", label: "Normal", range: "18.5–22.9" },
  { key: "over", label: "Overweight", range: "23.0–24.9" },
  { key: "obese", label: "Obese", range: "25.0 or above" },
];

/** Global WHO BMI bands. */
export const BMI_BANDS_WHO: Band[] = [
  { key: "under", label: "Underweight", range: "Below 18.5" },
  { key: "normal", label: "Normal", range: "18.5–24.9" },
  { key: "over", label: "Overweight", range: "25.0–29.9" },
  { key: "obese", label: "Obese", range: "30.0 or above" },
];

export function bmiBandAsian(v: number): Band {
  if (v < 18.5) return BMI_BANDS_ASIAN[0];
  if (v < 23) return BMI_BANDS_ASIAN[1];
  if (v < 25) return BMI_BANDS_ASIAN[2];
  return BMI_BANDS_ASIAN[3];
}

export function bmiBandWho(v: number): Band {
  if (v < 18.5) return BMI_BANDS_WHO[0];
  if (v < 25) return BMI_BANDS_WHO[1];
  if (v < 30) return BMI_BANDS_WHO[2];
  return BMI_BANDS_WHO[3];
}

// ─── HOMA-IR ──────────────────────────────────────────────────────────────

export type GlucoseUnit = "mgdl" | "mmol";

/** 1 mmol/L glucose = 18.016 mg/dL. */
export const MGDL_PER_MMOL_GLUCOSE = 18.016;

/**
 * HOMA-IR = fasting glucose (mg/dL) × fasting insulin (µIU/mL) / 405
 *        = fasting glucose (mmol/L) × fasting insulin (µIU/mL) / 22.5
 * Matthews DR et al., Diabetologia 1985;28:412–419.
 */
export function homaIr(glucose: number, unit: GlucoseUnit, insulinUIU: number): number {
  if (!(glucose > 0) || !(insulinUIU > 0)) return NaN;
  const mmol = unit === "mmol" ? glucose : glucose / MGDL_PER_MMOL_GLUCOSE;
  return (mmol * insulinUIU) / 22.5;
}

export const HOMA_BANDS: Band[] = [
  { key: "typical", label: "Typical insulin sensitivity", range: "Below 2.0" },
  { key: "borderline", label: "Borderline", range: "2.0–2.5" },
  { key: "resistant", label: "Suggests insulin resistance", range: "Above 2.5" },
];

export function homaBand(v: number): Band {
  if (v < 2.0) return HOMA_BANDS[0];
  if (v <= 2.5) return HOMA_BANDS[1];
  return HOMA_BANDS[2];
}

// ─── Anion gap ────────────────────────────────────────────────────────────

/**
 * Anion gap (mEq/L) = Na − (Cl + HCO3), or Na + K − (Cl + HCO3) when K is used.
 * Albumin-corrected AG = AG + 2.5 × (4.0 − albumin g/dL) (Figge et al., 1998).
 */
export function anionGap(na: number, cl: number, hco3: number, k?: number): number {
  if (!(na > 0) || !(cl > 0) || !(hco3 > 0)) return NaN;
  return na + (k && k > 0 ? k : 0) - (cl + hco3);
}

export function albuminCorrectedAnionGap(ag: number, albuminGdl: number): number {
  if (!Number.isFinite(ag) || !(albuminGdl > 0)) return NaN;
  return ag + 2.5 * (4.0 - albuminGdl);
}

/** Reference band without potassium: about 8–12 mEq/L (add ~4 when K is included). */
export function anionGapBand(v: number, withK: boolean): Band {
  const lo = withK ? 12 : 8;
  const hi = withK ? 16 : 12;
  if (v < lo) return { key: "low", label: "Below the usual range", range: `Below ${lo}` };
  if (v <= hi) return { key: "normal", label: "Within the usual range", range: `${lo}–${hi}` };
  return { key: "high", label: "Above the usual range", range: `Above ${hi}` };
}

// ─── Corrected calcium ────────────────────────────────────────────────────

/**
 * Corrected calcium (mg/dL) = measured Ca (mg/dL) + 0.8 × (4.0 − albumin g/dL)
 * (Payne RB et al., BMJ 1973;4:643–646).
 */
export function correctedCalcium(caMgDl: number, albuminGdl: number): number {
  if (!(caMgDl > 0) || !(albuminGdl > 0)) return NaN;
  return caMgDl + 0.8 * (4.0 - albuminGdl);
}

export type CalciumUnit = "mgdl" | "mmol";
/** 1 mmol/L calcium = 4.008 mg/dL. */
export const MGDL_PER_MMOL_CALCIUM = 4.008;

export function calciumToMgDl(v: number, unit: CalciumUnit): number {
  return unit === "mmol" ? v * MGDL_PER_MMOL_CALCIUM : v;
}

/** Albumin may be reported in g/dL (Indian labs) or g/L. */
export function albuminToGdl(v: number, unit: "gdl" | "gl"): number {
  return unit === "gl" ? v / 10 : v;
}

export function calciumBand(mgdl: number): Band {
  if (mgdl < 8.5) return { key: "low", label: "Below the usual range", range: "Below 8.5 mg/dL" };
  if (mgdl <= 10.2) return { key: "normal", label: "Within the usual range", range: "8.5–10.2 mg/dL" };
  return { key: "high", label: "Above the usual range", range: "Above 10.2 mg/dL" };
}

/** Round to one decimal place for display. */
export function r1(v: number): number {
  return Math.round(v * 10) / 10;
}
