/**
 * lib/calculators/phenoage.ts — Phenotypic Age ("PhenoAge", Levine et al., 2018).
 *
 * Source of the weights: Levine ME, et al. An epigenetic biomarker of aging for
 * lifespan and healthspan. Aging (Albany NY). 2018;10(4):573–591, Table 1
 * (PMC5940111). Full-precision intercept, weights and the year conversion are
 * taken from the BioAge R package (Kwon & Belsky, github.com/dayoonkwon/BioAge,
 * R/phenoage_calc.R, `orig = TRUE` branch), which implements the published
 * algorithm:
 *
 *   xb = -19.90667 − 0.03359355·albumin(g/L) + 0.009506491·creatinine(µmol/L)
 *        + 0.1953192·glucose(mmol/L) + 0.09536762·ln CRP(mg/dL)
 *        − 0.01199984·lymphocyte(%) + 0.02676401·MCV(fL) + 0.3306156·RDW(%)
 *        + 0.001868778·ALP(U/L) + 0.05542406·WBC(10³/µL) + 0.08035356·age(y)
 *   PhenoAge = (ln(0.0055305 · 1.51714 / 0.007692696) + xb) / 0.090165 + 141.50225
 *
 * (Algebraically identical to the Gompertz form:
 *  M = 1 − exp(−exp(xb)·(exp(120γ) − 1)/γ), γ = 0.007692696,
 *  PhenoAge = 141.50225 + ln(−0.0055305·ln(1 − M)) / 0.090165 — the closed form
 *  avoids M rounding to 1 for extreme inputs.)
 *
 * Inputs are taken in the units Indian and most US lab reports print and
 * converted here. The score was derived in a US cohort (NHANES); it is an
 * estimate for education, not a diagnosis or a lifespan prediction.
 */

export interface PhenoAgeInputs {
  age: number; // years
  albuminGdl: number; // g/dL
  creatinineMgdl: number; // mg/dL
  glucoseMgdl: number; // mg/dL
  crpMgL: number; // mg/L
  lymphocytePct: number; // %
  mcvFl: number; // fL
  rdwPct: number; // %
  alpUL: number; // U/L
  wbcThousand: number; // 10³/µL (= 10⁹/L)
}

const MGDL_PER_MMOL_GLUCOSE = 18.016;
const UMOL_PER_MGDL_CREATININE = 88.42;
/** CRP below this (mg/L) is treated as this value — many labs print "<0.1". */
export const CRP_FLOOR_MG_L = 0.1;

/** Plausible input limits; outside them the calculator refuses to answer. */
export const PHENOAGE_LIMITS: Record<keyof PhenoAgeInputs, [number, number]> = {
  age: [18, 100],
  albuminGdl: [1.5, 6.5],
  creatinineMgdl: [0.2, 15],
  glucoseMgdl: [40, 600],
  crpMgL: [0, 300],
  lymphocytePct: [1, 90],
  mcvFl: [50, 130],
  rdwPct: [9, 30],
  alpUL: [10, 1500],
  wbcThousand: [0.5, 50],
};

export function phenoAgeInputsValid(i: PhenoAgeInputs): boolean {
  return (Object.keys(PHENOAGE_LIMITS) as (keyof PhenoAgeInputs)[]).every((k) => {
    const v = i[k];
    const [lo, hi] = PHENOAGE_LIMITS[k];
    return Number.isFinite(v) && v >= lo && v <= hi;
  });
}

export function phenoAgeXb(i: PhenoAgeInputs): number {
  const albuminGL = i.albuminGdl * 10;
  const creatUmol = i.creatinineMgdl * UMOL_PER_MGDL_CREATININE;
  const glucoseMmol = i.glucoseMgdl / MGDL_PER_MMOL_GLUCOSE;
  const lnCrpMgdl = Math.log(Math.max(i.crpMgL, CRP_FLOOR_MG_L) / 10);
  return (
    -19.90667 +
    -0.03359355 * albuminGL +
    0.009506491 * creatUmol +
    0.1953192 * glucoseMmol +
    0.09536762 * lnCrpMgdl +
    -0.01199984 * i.lymphocytePct +
    0.02676401 * i.mcvFl +
    0.3306156 * i.rdwPct +
    0.001868778 * i.alpUL +
    0.05542406 * i.wbcThousand +
    0.08035356 * i.age
  );
}

/** Phenotypic age in years, or NaN when an input is missing or implausible. */
export function phenoAge(i: PhenoAgeInputs): number {
  if (!phenoAgeInputsValid(i)) return NaN;
  const xb = phenoAgeXb(i);
  return (Math.log((0.0055305 * 1.51714) / 0.007692696) + xb) / 0.090165 + 141.50225;
}

export interface PhenoAgeBand {
  key: "younger" | "similar" | "older";
  label: string;
}

/** Plain-language framing of the gap between PhenoAge and calendar age. */
export function phenoAgeBand(pheno: number, age: number): PhenoAgeBand {
  const gap = pheno - age;
  if (gap <= -2) return { key: "younger", label: "Your blood markers look younger than your age" };
  if (gap >= 2) return { key: "older", label: "Your blood markers look older than your age" };
  return { key: "similar", label: "Your blood markers look about your age" };
}
