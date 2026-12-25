import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BiologicalAgeCalculator } from "@/components/BiologicalAgeCalculator";
import {
  CalculatorPageShell,
  BandsTable,
  Section,
  Formula,
  calcBaseUrl,
  type CalculatorPageContent,
} from "@/components/CalculatorPageShell";

const C: CalculatorPageContent = {
  path: "/calculators/biological-age",
  name: "Biological Age Calculator (PhenoAge, from blood tests)",
  crumb: "Biological Age Calculator",
  h1: "Biological Age Calculator: Your Blood Test Age",
  intro:
    "Estimate your biological age from 9 routine blood test values and your age. It uses PhenoAge, a published research formula. Most values come from a CBC, a liver test, a kidney test, blood sugar and CRP.",
  description:
    "Free biological age calculator using the published PhenoAge formula. Enter 9 routine blood test values (albumin, creatinine, glucose, CRP, lymphocytes, MCV, RDW, ALP, WBC) and your age.",
  aboutName: "Phenotypic age (PhenoAge) from routine blood tests",
  purpose:
    "Helps a person see how their routine blood test results compare with their calendar age, using the published PhenoAge formula.",
  lastReviewed: "2026-12-25",
  disclaimer:
    "PhenoAge is a research estimate built from a US population study. It is not a diagnosis and does not predict how long you will live. One result can be moved by a recent illness. Talk to your doctor about your results.",
  ctaTitle: "Get all 9 values read for you",
  ctaBody:
    "Upload your blood test report and we will read every value against your own lab's range, and explain each one in plain language.",
  faqs: [
    {
      q: "What is biological age?",
      a: "Biological age is an estimate of how old your body seems from health markers, rather than from your birth date. Two people aged 50 can have quite different blood markers. This calculator uses PhenoAge, which combines 9 blood values with your age.",
    },
    {
      q: "Which blood tests do I need?",
      a: "You need albumin and alkaline phosphatase (in a liver function test), creatinine (kidney function test), fasting glucose, CRP, and four values from a complete blood count: lymphocyte percentage, MCV, RDW and white blood cell count. A full body checkup usually includes all of them except sometimes CRP.",
    },
    {
      q: "Is a higher biological age a problem?",
      a: "Not on its own. PhenoAge was built to study groups of people, and one result can be pushed up by a recent cold, an infection or a missed fast. Look at the trend over repeat tests, and talk to your doctor about any value outside your lab's range.",
    },
    {
      q: "Can I lower my biological age?",
      a: "The markers in PhenoAge respond to the same things that support general health: regular activity, good sleep, a balanced diet, not smoking and managing blood sugar. Research has not shown that changing your score changes how long you live, so use it as a nudge, not a target.",
    },
    {
      q: "Which unit should I use for CRP?",
      a: "Enter CRP in mg/L, the unit most labs print. If your report shows mg/dL, multiply by 10. An hs-CRP result works too. A result printed as less than 0.1 mg/L is counted as 0.1.",
    },
    {
      q: "Is this the same as an epigenetic or DNA age test?",
      a: "No. PhenoAge from blood tests is a different, simpler measure. Epigenetic age tests read DNA changes and need a special sample. This calculator only uses routine blood tests you may already have.",
    },
  ],
  related: [
    { label: "RDW", href: "/parameters/rdw", note: "the single biggest driver of the PhenoAge score." },
    { label: "CRP", href: "/parameters/crp", note: "a marker of inflammation used in the formula." },
    { label: "Albumin", href: "/parameters/albumin", note: "a liver-made protein; higher values lower the estimate." },
    { label: "Alkaline phosphatase (ALP)", href: "/parameters/alkaline-phosphatase-alp", note: "a liver and bone enzyme used in the formula." },
    { label: "Fasting glucose", href: "/parameters/fasting-glucose", note: "blood sugar from a fasting sample." },
    { label: "Annual blood test review", href: "/annual-blood-test-review", note: "see how your results change year to year." },
  ],
  sources: [
    "Levine ME, Lu AT, Quach A, et al. An epigenetic biomarker of aging for lifespan and healthspan. Aging (Albany NY). 2018;10(4):573–591.",
    "Liu Z, Kuo PL, Horvath S, Crimmins E, Ferrucci L, Levine ME. A new aging measure captures morbidity and mortality risk across diverse subpopulations from NHANES IV: A cohort study. PLoS Med. 2018;15(12):e1002718.",
    "Kwon D, Belsky DW. A toolkit for quantification of biological age from blood chemistry and organ function test data: BioAge. GeroScience. 2021;43(6):2795–2808.",
  ],
};

export function generateMetadata(): Metadata {
  const url = `${calcBaseUrl()}${C.path}`;
  return {
    title: `Biological Age Calculator from Blood Tests (PhenoAge) | ${brand.name}`,
    description: C.description,
    keywords: ["biological age calculator", "phenoage calculator", "blood test biological age", "biological age test"],
    alternates: { canonical: url },
    openGraph: { title: C.name, description: C.description, url, images: [`${calcBaseUrl()}/og-default.png`] },
  };
}

export default function BiologicalAgeCalculatorPage() {
  return (
    <CalculatorPageShell c={C} calculator={<BiologicalAgeCalculator />}>
      <Section title="How to read your result">
        <BandsTable
          head={["Biological age vs your age", "What it suggests"]}
          rows={[
            ["2 or more years younger", "Your blood markers look younger than your age"],
            ["Within 2 years either way", "Your blood markers look about your age"],
            ["2 or more years older", "Your blood markers look older than your age — worth a look at which values drive it"],
          ]}
        />
      </Section>
      <Section title="How PhenoAge is calculated">
        <Formula
          text={`Step 1: combine the 10 inputs into one score (xb):\nxb = −19.907 − 0.0336 × albumin (g/L) + 0.0095 × creatinine (µmol/L)\n   + 0.1953 × glucose (mmol/L) + 0.0954 × ln CRP (mg/dL)\n   − 0.0120 × lymphocytes (%) + 0.0268 × MCV (fL) + 0.3306 × RDW (%)\n   + 0.00188 × ALP (U/L) + 0.0554 × WBC (10³/µL) + 0.0804 × age (years)\n\nStep 2: convert the score into years:\nPhenoAge = 141.50 + ln(−0.00553 × ln(1 − M)) ÷ 0.090165\nwhere M = 1 − exp(−exp(xb) × (exp(120 × 0.0077) − 1) ÷ 0.0077)\n\nThe calculator converts your report's units (g/dL, mg/dL, mg/L) for you.`}
        />
      </Section>
    </CalculatorPageShell>
  );
}
