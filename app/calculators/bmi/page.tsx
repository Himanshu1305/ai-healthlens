import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BmiCalculator } from "@/components/SimpleCalculators";
import {
  CalculatorPageShell,
  BandsTable,
  Section,
  Formula,
  calcBaseUrl,
  type CalculatorPageContent,
} from "@/components/CalculatorPageShell";
import { BMI_BANDS_ASIAN, BMI_BANDS_WHO } from "@/lib/calculators/simple";

const C: CalculatorPageContent = {
  path: "/calculators/bmi",
  name: "BMI Calculator for Indians (Asian cut-offs)",
  crumb: "BMI Calculator",
  h1: "BMI Calculator for Indians",
  intro:
    "Work out your body mass index from your height and weight in cm and kg, or feet, inches and pounds. Results are shown against the lower Asian and Indian cut-offs, which flag health risk at a lower weight than the global WHO bands.",
  description:
    "Free BMI calculator using Indian and Asian cut-offs (overweight from 23, obese from 25) alongside the global WHO bands. Enter height in cm or feet and inches, and weight in kg or lb.",
  aboutName: "Body mass index (BMI)",
  purpose: "Helps a person understand their body mass index against Indian/Asian and global WHO cut-offs.",
  lastReviewed: "2026-12-01",
  disclaimer:
    "BMI is a screening measure based on height and weight only. It does not measure body fat directly or give a diagnosis. Talk to your doctor about your result.",
  ctaTitle: "See how your weight connects to your blood tests",
  ctaBody:
    "Upload your blood test report to see your sugar, cholesterol and liver markers explained together, each against your own lab's range.",
  faqs: [
    {
      q: "What is a normal BMI for Indians?",
      a: "For Indian and other Asian adults, a BMI of 18.5–22.9 is considered normal, 23–24.9 overweight, and 25 or above obese. These cut-offs are lower than the global WHO bands because South Asians tend to develop diabetes and heart disease at lower body weights.",
    },
    {
      q: "Why are BMI cut-offs lower for Indians?",
      a: "At the same BMI, South Asians on average carry more body fat, especially around the abdomen, and have a higher risk of diabetes, high blood pressure and heart disease than people of European descent. A WHO expert consultation and an Indian consensus statement therefore recommend lower action points.",
    },
    {
      q: "Is BMI accurate?",
      a: "BMI is a quick, useful starting point, but it cannot tell fat from muscle. Very muscular people may have a high BMI without excess fat, and older adults may have a normal BMI with too little muscle. Waist size adds useful information.",
    },
    {
      q: "What waist size is healthy for Indians?",
      a: "Indian guidance commonly uses a waist circumference of 90 cm or more in men and 80 cm or more in women as a sign of abdominal obesity, which raises metabolic risk even when BMI looks normal.",
    },
    {
      q: "Can I use this BMI calculator for children?",
      a: "No. Children and teenagers need age- and sex-specific BMI charts. Ask your child's doctor to plot their BMI on a growth chart.",
    },
  ],
  related: [
    { label: "HbA1c test guide", href: "/blog/hba1c-test", note: "diabetes risk rises with BMI, especially in Indians." },
    { label: "Lipid profile test guide", href: "/blog/lipid-profile-test", note: "excess weight often shows up as high triglycerides and low HDL." },
    { label: "Liver function test guide", href: "/blog/liver-function-test", note: "fatty liver is closely linked to weight around the waist." },
    { label: "HOMA-IR calculator", href: "/calculators/homa-ir", note: "estimate insulin resistance from fasting glucose and insulin." },
  ],
  sources: [
    "WHO Expert Consultation. Appropriate body-mass index for Asian populations and its implications for policy and intervention strategies. Lancet. 2004;363(9403):157–163.",
    "Misra A, et al. Consensus statement for diagnosis of obesity, abdominal obesity and the metabolic syndrome for Asian Indians and recommendations for physical activity, medical and surgical management. J Assoc Physicians India. 2009;57:163–170.",
    "World Health Organization. Obesity: preventing and managing the global epidemic. WHO Technical Report Series 894. Geneva: WHO; 2000.",
  ],
};

export function generateMetadata(): Metadata {
  const url = `${calcBaseUrl()}${C.path}`;
  return {
    title: `BMI Calculator for Indians — Asian Cut-offs | ${brand.name}`,
    description: C.description,
    keywords: ["bmi calculator", "bmi calculator india", "bmi calculator for indian", "asian bmi calculator", "bmi in kg and feet"],
    alternates: { canonical: url },
    openGraph: { title: C.name, description: C.description, url, images: [`${calcBaseUrl()}/og-default.png`] },
  };
}

export default function BmiCalculatorPage() {
  return (
    <CalculatorPageShell c={C} calculator={<BmiCalculator />}>
      <Section title="BMI categories: Indian vs global">
        <p className="mt-2 text-sm text-muted">BMI in kg/m². Indian and Asian cut-offs flag risk earlier.</p>
        <BandsTable
          head={["Category", "Indian / Asian", "Global WHO"]}
          rows={BMI_BANDS_ASIAN.map((b, i) => [b.label, b.range, BMI_BANDS_WHO[i].range])}
        />
      </Section>
      <Section title="How BMI is calculated">
        <Formula text={`BMI = weight (kg) ÷ height (m)²\n\nExample: 68 kg, 165 cm → 68 ÷ (1.65 × 1.65) = 25.0`} />
      </Section>
    </CalculatorPageShell>
  );
}
