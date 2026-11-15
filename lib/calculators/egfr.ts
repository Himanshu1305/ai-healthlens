/**
 * lib/calculators/egfr.ts — CKD-EPI 2021 (race-free) eGFR + KDIGO 2024 G-stage.
 * Pure and dependency-free so it is unit-testable and shared by the page copy.
 *
 *   eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^(−1.200) × 0.9938^Age × (1.012 if female)
 *   κ = 0.7 (female) / 0.9 (male);  α = −0.241 (female) / −0.302 (male)
 *   Scr in mg/dL. 1 mg/dL = 88.4 µmol/L.
 *
 * Source: Inker LA et al., N Engl J Med 2021;385:1737-49. Staging: KDIGO 2024
 * CKD guideline (Kidney Int 2024;105(4S)).
 */

export type Sex = "male" | "female";
export type CreatinineUnit = "mgdl" | "umol";

export const UMOL_PER_MGDL = 88.4;

export interface EgfrStage {
  stage: "G1" | "G2" | "G3a" | "G3b" | "G4" | "G5";
  label: string;
  /** Human range, e.g. "60–89". */
  range: string;
}

export const EGFR_STAGES: EgfrStage[] = [
  { stage: "G1", label: "Normal or high", range: "90 or above" },
  { stage: "G2", label: "Mildly decreased", range: "60–89" },
  { stage: "G3a", label: "Mildly to moderately decreased", range: "45–59" },
  { stage: "G3b", label: "Moderately to severely decreased", range: "30–44" },
  { stage: "G4", label: "Severely decreased", range: "15–29" },
  { stage: "G5", label: "Kidney failure", range: "Below 15" },
];

export function creatinineToMgDl(value: number, unit: CreatinineUnit): number {
  return unit === "umol" ? value / UMOL_PER_MGDL : value;
}

/** CKD-EPI 2021 eGFR in mL/min/1.73 m². Returns NaN for non-positive inputs. */
export function ckdEpi2021(scrMgDl: number, age: number, sex: Sex): number {
  if (!(scrMgDl > 0) || !(age >= 0)) return NaN;
  const female = sex === "female";
  const kappa = female ? 0.7 : 0.9;
  const alpha = female ? -0.241 : -0.302;
  const ratio = scrMgDl / kappa;
  const egfr =
    142 *
    Math.pow(Math.min(ratio, 1), alpha) *
    Math.pow(Math.max(ratio, 1), -1.2) *
    Math.pow(0.9938, age) *
    (female ? 1.012 : 1);
  return egfr;
}

/** KDIGO G-stage for an eGFR value (mL/min/1.73 m²). */
export function egfrStage(egfr: number): EgfrStage {
  if (egfr >= 90) return EGFR_STAGES[0];
  if (egfr >= 60) return EGFR_STAGES[1];
  if (egfr >= 45) return EGFR_STAGES[2];
  if (egfr >= 30) return EGFR_STAGES[3];
  if (egfr >= 15) return EGFR_STAGES[4];
  return EGFR_STAGES[5];
}
