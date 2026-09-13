/**
 * content/parameters/condition-links.ts — NIGHT23 Task 1. Named conditions a
 * parameter is clearly ASSOCIATED with, added to the MedicalWebPage `about` array
 * as MedicalCondition entities. Association only — never "the patient has X".
 * Authored conservatively: only where the association is textbook-standard.
 */
export const PARAMETER_CONDITIONS: Record<string, string[]> = {
  Hemoglobin: ["Anaemia"],
  Ferritin: ["Iron deficiency anaemia"],
  "Serum Iron": ["Iron deficiency anaemia"],
  "Transferrin Saturation": ["Iron deficiency anaemia"],
  HbA1c: ["Diabetes mellitus", "Prediabetes"],
  "Fasting Glucose": ["Diabetes mellitus", "Prediabetes"],
  "Fasting Insulin": ["Insulin resistance"],
  "HOMA-IR": ["Insulin resistance"],
  TSH: ["Hypothyroidism", "Hyperthyroidism"],
  "Free T4 (FT4)": ["Hypothyroidism", "Hyperthyroidism"],
  "Anti-TPO Antibody": ["Autoimmune thyroiditis"],
  "LDL Cholesterol": ["Dyslipidaemia"],
  "HDL Cholesterol": ["Dyslipidaemia"],
  Triglycerides: ["Dyslipidaemia"],
  "Non-HDL Cholesterol": ["Dyslipidaemia"],
  Creatinine: ["Chronic kidney disease"],
  eGFR: ["Chronic kidney disease"],
  "Uric Acid": ["Gout", "Hyperuricaemia"],
  "Vitamin D (25-OH)": ["Vitamin D deficiency"],
  "Vitamin B12": ["Vitamin B12 deficiency"],
  Folate: ["Folate deficiency"],
  "ALT (SGPT)": ["Hepatitis", "Fatty liver disease"],
  "AST (SGOT)": ["Hepatitis", "Fatty liver disease"],
  GGT: ["Fatty liver disease"],
  Calcium: ["Hypocalcaemia", "Hypercalcaemia"],
  "hs-CRP": ["Inflammation"],
  ESR: ["Inflammation"],
};

export function conditionsForParameter(canonical: string): string[] {
  return PARAMETER_CONDITIONS[canonical] ?? [];
}
