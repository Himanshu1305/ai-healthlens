import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { HomaIrCalculator } from "@/components/SimpleCalculators";
import {
  CalculatorPageShell,
  BandsTable,
  Section,
  Formula,
  calcBaseUrl,
  type CalculatorPageContent,
} from "@/components/CalculatorPageShell";
import { HOMA_BANDS } from "@/lib/calculators/simple";

const C: CalculatorPageContent = {
  path: "/calculators/homa-ir",
  name: "HOMA-IR Calculator (Insulin Resistance)",
  crumb: "HOMA-IR Calculator",
  h1: "HOMA-IR Calculator: Check Insulin Resistance",
  intro:
    "Estimate insulin resistance from your fasting glucose and fasting insulin results. Enter glucose in mg/dL or mmol/L and insulin in µIU/mL, both from the same fasting blood sample.",
  description:
    "Free HOMA-IR calculator. Enter fasting glucose (mg/dL or mmol/L) and fasting insulin (µIU/mL) to estimate insulin resistance, with plain-language bands and India-relevant context.",
  aboutName: "Homeostatic model assessment of insulin resistance (HOMA-IR)",
  purpose: "Helps a person understand fasting glucose and insulin results by estimating insulin resistance (HOMA-IR).",
  lastReviewed: "2026-12-01",
  disclaimer:
    "HOMA-IR is an estimate from one fasting sample, and cut-offs vary between populations and labs. It does not give a diagnosis. Talk to your doctor about your result.",
  ctaTitle: "See your sugar markers together",
  ctaBody:
    "Upload your blood test report to see fasting glucose, HbA1c and insulin explained together, each against your own lab's range.",
  faqs: [
    {
      q: "What is HOMA-IR?",
      a: "HOMA-IR (homeostatic model assessment of insulin resistance) is a simple estimate of how hard your body has to work to keep blood sugar normal. It is calculated from a fasting glucose and a fasting insulin result taken at the same time.",
    },
    {
      q: "What is a normal HOMA-IR?",
      a: "There is no single agreed cut-off. A HOMA-IR below about 2.0 usually reflects typical insulin sensitivity, while values above about 2.5 are often used to suggest insulin resistance, including in several Indian studies. Your doctor will interpret it alongside your weight, waist size, HbA1c and lipids.",
    },
    {
      q: "Do I need to fast for a HOMA-IR test?",
      a: "Yes. Both glucose and insulin must come from the same fasting sample, usually after 8–12 hours without food. A non-fasting insulin result cannot be used.",
    },
    {
      q: "Can insulin resistance be reversed?",
      a: "Often, yes. Weight loss — especially around the waist — regular physical activity, better sleep and cutting refined carbohydrates and sugar can improve insulin sensitivity. Your doctor can guide follow-up tests.",
    },
    {
      q: "Can I use HOMA-IR if I have diabetes?",
      a: "HOMA-IR is less reliable in people already treated for diabetes, especially those using insulin, because the formula assumes the body's own insulin. Ask your doctor before relying on it.",
    },
  ],
  related: [
    { label: "HbA1c test guide", href: "/blog/hba1c-test", note: "your 3-month average sugar, often read with HOMA-IR." },
    { label: "Fasting glucose", href: "/parameters/fasting-glucose", note: "the glucose value this calculator uses." },
    { label: "Fasting insulin", href: "/parameters/fasting-insulin", note: "the insulin value this calculator uses." },
    { label: "BMI calculator for Indians", href: "/calculators/bmi", note: "weight and waist size are closely tied to insulin resistance." },
  ],
  sources: [
    "Matthews DR, et al. Homeostasis model assessment: insulin resistance and β-cell function from fasting plasma glucose and insulin concentrations in man. Diabetologia. 1985;28(7):412–419.",
    "Wallace TM, Levy JC, Matthews DR. Use and abuse of HOMA modeling. Diabetes Care. 2004;27(6):1487–1495.",
    "Singh Y, Garg MK, Tandon N, Marwaha RK. A study of insulin resistance by HOMA-IR and its cut-off value to identify metabolic syndrome in urban Indian adolescents. J Clin Res Pediatr Endocrinol. 2013;5(4):245–251.",
  ],
};

export function generateMetadata(): Metadata {
  const url = `${calcBaseUrl()}${C.path}`;
  return {
    title: `HOMA-IR Calculator — Insulin Resistance | ${brand.name}`,
    description: C.description,
    keywords: ["homa ir calculator", "insulin resistance calculator", "homa-ir normal range", "homa ir test"],
    alternates: { canonical: url },
    openGraph: { title: C.name, description: C.description, url, images: [`${calcBaseUrl()}/og-default.png`] },
  };
}

export default function HomaIrCalculatorPage() {
  return (
    <CalculatorPageShell c={C} calculator={<HomaIrCalculator />}>
      <Section title="HOMA-IR bands">
        <p className="mt-2 text-sm text-muted">Cut-offs vary between studies and populations. Use these as a rough guide only.</p>
        <BandsTable head={["HOMA-IR", "What it usually suggests"]} rows={HOMA_BANDS.map((b) => [b.range, b.label])} />
      </Section>
      <Section title="How HOMA-IR is calculated">
        <Formula
          text={`HOMA-IR = fasting glucose (mg/dL) × fasting insulin (µIU/mL) ÷ 405\n        = fasting glucose (mmol/L) × fasting insulin (µIU/mL) ÷ 22.5\n\nExample: glucose 95 mg/dL, insulin 10 µIU/mL → 95 × 10 ÷ 405 ≈ 2.3`}
        />
      </Section>
    </CalculatorPageShell>
  );
}
