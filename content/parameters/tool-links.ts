/**
 * content/parameters/tool-links.ts — SEO Sprint 1 (E.3). The reverse half of the
 * internal-link loop: calculators and blog guides that link BACK to the
 * parameter pages they build on, so each parameter page links out to the tool or
 * guide that explains it further. Keyed by the parameter's canonical name.
 */
import type { RelatedLink } from "@/components/RelatedContent";

const EGFR: RelatedLink = { label: "eGFR calculator (CKD-EPI 2021)", href: "/calculators/egfr" };
const CHOL: RelatedLink = { label: "Cholesterol ratio calculator", href: "/calculators/cholesterol-ratio" };
const LIPID: RelatedLink = { label: "Lipid profile test guide", href: "/blog/lipid-profile-test" };
const LFT: RelatedLink = { label: "Liver function test (LFT) guide", href: "/blog/liver-function-test" };
const THYROID: RelatedLink = { label: "Thyroid profile test guide", href: "/blog/thyroid-profile-test" };
const HOMA: RelatedLink = { label: "HOMA-IR calculator", href: "/calculators/homa-ir" };
const CORR_CA: RelatedLink = { label: "Corrected calcium calculator", href: "/calculators/corrected-calcium" };
const AG: RelatedLink = { label: "Anion gap calculator", href: "/calculators/anion-gap" };

export const PARAMETER_TOOL_LINKS: Record<string, RelatedLink[]> = {
  Creatinine: [EGFR, { label: "Creatinine blood test guide", href: "/blog/creatinine-blood-test" }],
  Urea: [EGFR],
  "BUN/Creatinine Ratio": [EGFR],
  "LDL Cholesterol": [CHOL, LIPID],
  "HDL Cholesterol": [CHOL, LIPID],
  "Total Cholesterol": [CHOL, LIPID],
  "Non-HDL Cholesterol": [CHOL, LIPID],
  "TC/HDL Ratio": [CHOL],
  "LDL : HDL Ratio": [CHOL],
  TSH: [{ label: "TSH blood test guide", href: "/blog/tsh-blood-test" }, THYROID],
  MCV: [{ label: "MCV blood test guide", href: "/blog/mcv-blood-test" }],
  MCH: [{ label: "MCH blood test guide", href: "/blog/mch-blood-test" }],
  Hemoglobin: [{ label: "Hemoglobin blood test guide", href: "/blog/hemoglobin-blood-test" }],
  WBC: [{ label: "WBC blood test guide", href: "/blog/wbc-blood-test" }],
  "Platelet Count": [{ label: "Platelet count blood test guide", href: "/blog/platelet-count-blood-test" }],
  Triglycerides: [CHOL, LIPID],
  HbA1c: [{ label: "A1C calculator", href: "/calculators/a1c" }, { label: "HbA1c test guide", href: "/blog/hba1c-test" }],
  "Vitamin D (25-OH)": [{ label: "Vitamin D test guide", href: "/blog/vitamin-d-test" }],
  CRP: [{ label: "CRP blood test guide", href: "/blog/crp-blood-test" }],
  "hs-CRP": [{ label: "CRP blood test guide", href: "/blog/crp-blood-test" }],
  "ALT (SGPT)": [LFT],
  "AST (SGOT)": [LFT],
  "Total Bilirubin": [LFT],
  GGT: [LFT],
  "Free T4 (FT4)": [THYROID],
  "Free T3 (FT3)": [THYROID],
  "Fasting Insulin": [HOMA],
  "Fasting Glucose": [HOMA],
  Calcium: [CORR_CA],
  "Anion Gap": [AG],
};

export function toolLinksFor(canonical: string): RelatedLink[] {
  return PARAMETER_TOOL_LINKS[canonical] ?? [];
}
