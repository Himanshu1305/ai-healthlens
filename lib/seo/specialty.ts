/**
 * lib/seo/specialty.ts — maps a parameter's body system to the medical specialty
 * named in its MedicalTest JSON-LD node (SEO Sprint 1, E.1). Organisational
 * metadata only — it names who usually reads the test, never a diagnosis.
 */
import type { SystemSlug } from "@/content/systems/taxonomy";

const SPECIALTY_BY_SYSTEM: Record<SystemSlug, string> = {
  "heart-cholesterol": "Cardiology",
  "blood-sugar": "Endocrinology",
  liver: "Hepatology",
  kidney: "Nephrology",
  thyroid: "Endocrinology",
  "blood-haemoglobin": "Hematology",
  "vitamins-minerals": "Nutrition",
  "bone-calcium": "Endocrinology",
  pancreas: "Endocrinology",
  "inflammation-immunity": "Immunology",
  hormones: "Endocrinology",
  "cancer-markers": "Oncology",
  infection: "Infectious disease",
};

export function specialtyForSystem(system: string): string {
  return SPECIALTY_BY_SYSTEM[system as SystemSlug] ?? "General practice";
}
