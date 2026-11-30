/**
 * content/parameters/tool-links.ts — SEO Sprint 1 (E.3). The reverse half of the
 * internal-link loop: calculators and blog guides that link BACK to the
 * parameter pages they build on, so each parameter page links out to the tool or
 * guide that explains it further. Keyed by the parameter's canonical name.
 */
import type { RelatedLink } from "@/components/RelatedContent";

const EGFR: RelatedLink = { label: "eGFR calculator (CKD-EPI 2021)", href: "/calculators/egfr" };
const CHOL: RelatedLink = { label: "Cholesterol ratio calculator", href: "/calculators/cholesterol-ratio" };

export const PARAMETER_TOOL_LINKS: Record<string, RelatedLink[]> = {
  Creatinine: [EGFR, { label: "Creatinine blood test guide", href: "/blog/creatinine-blood-test" }],
  Urea: [EGFR],
  "BUN/Creatinine Ratio": [EGFR],
  "LDL Cholesterol": [CHOL],
  "HDL Cholesterol": [CHOL],
  "Total Cholesterol": [CHOL],
  "Non-HDL Cholesterol": [CHOL],
  "TC/HDL Ratio": [CHOL],
  "LDL : HDL Ratio": [CHOL],
  TSH: [{ label: "TSH blood test guide", href: "/blog/tsh-blood-test" }],
  MCV: [{ label: "MCV blood test guide", href: "/blog/mcv-blood-test" }],
  MCH: [{ label: "MCH blood test guide", href: "/blog/mch-blood-test" }],
  Hemoglobin: [{ label: "Hemoglobin blood test guide", href: "/blog/hemoglobin-blood-test" }],
  WBC: [{ label: "WBC blood test guide", href: "/blog/wbc-blood-test" }],
  "Platelet Count": [{ label: "Platelet count blood test guide", href: "/blog/platelet-count-blood-test" }],
};

export function toolLinksFor(canonical: string): RelatedLink[] {
  return PARAMETER_TOOL_LINKS[canonical] ?? [];
}
