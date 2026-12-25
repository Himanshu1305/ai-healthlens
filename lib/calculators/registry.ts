/**
 * lib/calculators/registry.ts — every published calculator, used by the
 * /calculators index and the homepage / learn-hub "guides and tools" links.
 */
export interface CalculatorEntry {
  slug: string;
  title: string;
  /** Short label for compact link lists. */
  short: string;
  description: string;
}

export const CALCULATORS: CalculatorEntry[] = [
  {
    slug: "biological-age",
    title: "Biological Age Calculator (PhenoAge)",
    short: "Biological age calculator",
    description:
      "Estimate your biological age from 9 routine blood test values and your age, using the published PhenoAge formula.",
  },
  {
    slug: "a1c",
    title: "A1C to eAG Calculator",
    short: "A1C calculator",
    description:
      "Convert your HbA1c percentage to estimated average glucose (mg/dL or mmol/L) using the ADA 2024 formula.",
  },
  {
    slug: "egfr",
    title: "eGFR Calculator (CKD-EPI 2021)",
    short: "eGFR calculator",
    description:
      "Estimate kidney function from serum creatinine, age and sex using the race-free CKD-EPI 2021 equation and KDIGO stages.",
  },
  {
    slug: "cholesterol-ratio",
    title: "Cholesterol Ratio Calculator",
    short: "Cholesterol ratio calculator",
    description:
      "Work out your total cholesterol to HDL ratio, LDL to HDL ratio and non-HDL cholesterol from your lipid panel.",
  },
  {
    slug: "bmi",
    title: "BMI Calculator for Indians",
    short: "BMI calculator",
    description:
      "Body mass index from height and weight (cm/kg or ft-in/lb), shown against Indian/Asian and global WHO cut-offs.",
  },
  {
    slug: "homa-ir",
    title: "HOMA-IR Calculator",
    short: "HOMA-IR calculator",
    description: "Estimate insulin resistance from your fasting glucose and fasting insulin results.",
  },
  {
    slug: "anion-gap",
    title: "Anion Gap Calculator",
    short: "Anion gap calculator",
    description:
      "Calculate the anion gap from sodium, chloride and bicarbonate, with optional potassium and albumin correction.",
  },
  {
    slug: "corrected-calcium",
    title: "Corrected Calcium Calculator",
    short: "Corrected calcium calculator",
    description: "Adjust your total calcium result for a low or high albumin, in mg/dL or mmol/L.",
  },
];
