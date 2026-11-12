/**
 * content/parameters/directions.ts — Day 7 clinical direction field.
 *
 * DEFAULT IS `balance`. A parameter is only given `higher_is_better` /
 * `lower_is_better` where a NAMED body genuinely supports it, each with a
 * citation (T3/T4). Direction is EDUCATIONAL CONTEXT — it never overrides or
 * contradicts the computed flag. The overwhelming majority stay `balance`.
 *
 * Explanations follow the Plain-Language Standard (S1–S8): one calm idea, ≤25
 * words, everyday words.
 */
import type { Direction } from "@/lib/types";
import type { Source } from "@/content/parameters/types";

export interface DirectionOverride {
  direction: Exclude<Direction, "balance">;
  explanation: string;
  source: Source;
}

const NCEP: Source = {
  body: "NCEP ATP III",
  detail:
    "National Cholesterol Education Program, Adult Treatment Panel III (Third Report)",
  year: "2002",
};
const AHA_ACC_CHOL: Source = {
  body: "AHA/ACC",
  detail: "Guideline on the Management of Blood Cholesterol",
  year: "2018",
};
const KDIGO: Source = {
  body: "KDIGO",
  detail:
    "Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
  year: "2012",
};
const ADA: Source = {
  body: "ADA",
  detail: "Standards of Care in Diabetes",
  year: "2024",
};
const AHA_CDC: Source = {
  body: "AHA/CDC",
  detail: "Markers of Inflammation and Cardiovascular Disease scientific statement",
  year: "2003",
};
const AHA_LPA: Source = {
  body: "AHA",
  detail: "Lipoprotein(a) scientific statement",
  year: "2021",
};

/** Keyed by canonical name (must match the facts exactly). */
export const DIRECTION_OVERRIDES: Record<string, DirectionOverride> = {
  "HDL Cholesterol": {
    direction: "higher_is_better",
    explanation:
      "For this 'good' cholesterol, higher is generally better, as it helps carry cholesterol away from your blood vessels.",
    source: NCEP,
  },
  "Apolipoprotein A1": {
    direction: "higher_is_better",
    explanation:
      "Higher is generally better, as this protein is the main building block of the protective 'good' cholesterol.",
    source: AHA_ACC_CHOL,
  },
  eGFR: {
    direction: "higher_is_better",
    explanation:
      "A higher number here generally means your kidneys are filtering waste from the blood better.",
    source: KDIGO,
  },
  "LDL Cholesterol": {
    direction: "lower_is_better",
    explanation:
      "For this 'bad' cholesterol, lower is generally better, because high levels can build up in your blood vessels over time.",
    source: NCEP,
  },
  "Total Cholesterol": {
    direction: "lower_is_better",
    explanation:
      "Lower is generally better here, though your doctor also looks at the good and bad cholesterol split, not just the total.",
    source: NCEP,
  },
  Triglycerides: {
    direction: "lower_is_better",
    explanation:
      "For this blood fat, lower is generally better, because high levels are linked with heart and blood-vessel risk.",
    source: NCEP,
  },
  "VLDL Cholesterol": {
    direction: "lower_is_better",
    explanation:
      "Lower is generally better for this cholesterol particle, which mostly carries blood fats called triglycerides.",
    source: NCEP,
  },
  "Non-HDL Cholesterol": {
    direction: "lower_is_better",
    explanation:
      "Lower is generally better, as this adds up all the cholesterol types linked with higher heart risk.",
    source: NCEP,
  },
  "TC/HDL Ratio": {
    direction: "lower_is_better",
    explanation:
      "A lower ratio is generally better, as it weighs your total cholesterol against the protective 'good' portion.",
    source: NCEP,
  },
  "Apolipoprotein B": {
    direction: "lower_is_better",
    explanation:
      "Lower is generally better, as this protein marks the cholesterol particles that can lodge in blood vessels.",
    source: AHA_ACC_CHOL,
  },
  "ApoB/ApoA1 Ratio": {
    direction: "lower_is_better",
    explanation:
      "A lower ratio is generally better, weighing the harmful cholesterol particles against the protective ones.",
    source: AHA_ACC_CHOL,
  },
  "Lipoprotein(a)": {
    direction: "lower_is_better",
    explanation:
      "Lower is generally better, as a high level is an inherited risk factor for heart disease.",
    source: AHA_LPA,
  },
  HbA1c: {
    direction: "lower_is_better",
    explanation:
      "Within a healthy range, lower is generally better here, as it reflects steadier blood sugar over about three months.",
    source: ADA,
  },
  "hs-CRP": {
    direction: "lower_is_better",
    explanation:
      "Lower is generally better here, as this marker tends to rise when there is inflammation in the body.",
    source: AHA_CDC,
  },
  "HOMA-IR": {
    direction: "lower_is_better",
    explanation:
      "A lower score generally suggests your cells are responding to insulin well. This is the more reassuring direction.",
    source: {
      body: "RSSDI",
      detail:
        "RSSDI Clinical Practice Recommendations for the Management of Type 2 Diabetes Mellitus",
      year: "2022",
    },
  },
  "Albumin-Creatinine Ratio (ACR)": {
    direction: "lower_is_better",
    explanation:
      "A lower value is generally better, as it means very little protein is leaking into your urine.",
    source: KDIGO,
  },
};

/** The plain-language misconception-correcting sentence for `balance` params. */
export function balanceExplanation(): string {
  return "This isn't a case where higher or lower is better. Your body keeps it in a narrow band, and both directions can matter.";
}

export function directionFor(canonical: string): Direction {
  return DIRECTION_OVERRIDES[canonical]?.direction ?? "balance";
}
