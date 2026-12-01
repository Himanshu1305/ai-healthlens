import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { CorrectedCalciumCalculator } from "@/components/SimpleCalculators";
import {
  CalculatorPageShell,
  BandsTable,
  Section,
  Formula,
  calcBaseUrl,
  type CalculatorPageContent,
} from "@/components/CalculatorPageShell";

const C: CalculatorPageContent = {
  path: "/calculators/corrected-calcium",
  name: "Corrected Calcium Calculator (for albumin)",
  crumb: "Corrected Calcium Calculator",
  h1: "Corrected Calcium Calculator",
  intro:
    "Adjust your total calcium result for a low or high albumin. Enter calcium in mg/dL or mmol/L and albumin in g/dL or g/L, both from the same report.",
  description:
    "Free corrected calcium calculator. Adjust total serum calcium for albumin using the Payne formula, in mg/dL or mmol/L, with the usual reference range.",
  aboutName: "Albumin-corrected serum calcium",
  purpose: "Helps a person understand a total calcium result by adjusting it for the albumin level.",
  lastReviewed: "2026-12-01",
  disclaimer:
    "Corrected calcium is an estimate and can be misleading in kidney disease or serious illness, where an ionised calcium test is more accurate. It does not give a diagnosis. Talk to your doctor about your result.",
  ctaTitle: "See your calcium and bone markers together",
  ctaBody:
    "Upload your blood test report to see calcium, albumin and vitamin D explained together, each against your own lab's range.",
  faqs: [
    {
      q: "What is corrected calcium?",
      a: "About 40% of the calcium in your blood is bound to albumin. When albumin is low, total calcium reads lower even if the active calcium is normal. Corrected calcium adjusts the total calcium to estimate what it would be with a normal albumin of 4.0 g/dL.",
    },
    {
      q: "What is the formula for corrected calcium?",
      a: "Corrected calcium (mg/dL) = measured calcium (mg/dL) + 0.8 × (4.0 − albumin in g/dL). For example, a calcium of 8.0 mg/dL with albumin of 3.0 g/dL corrects to 8.8 mg/dL.",
    },
    {
      q: "What is a normal corrected calcium?",
      a: "A typical range is about 8.5–10.2 mg/dL (2.12–2.55 mmol/L), though labs vary slightly. Values below or above the range should be discussed with your doctor.",
    },
    {
      q: "When is corrected calcium not reliable?",
      a: "The correction can be inaccurate in advanced kidney disease, critical illness, and when blood pH is abnormal. In these situations doctors prefer to measure ionised (free) calcium directly.",
    },
    {
      q: "What causes high or low calcium?",
      a: "High calcium is most often due to an overactive parathyroid gland or, less often, some cancers or excess vitamin D. Low calcium is commonly linked to vitamin D deficiency, low magnesium, kidney disease or low parathyroid hormone. Your doctor will look at the full picture.",
    },
  ],
  related: [
    { label: "Calcium", href: "/parameters/calcium", note: "reference ranges and questions to ask your doctor." },
    { label: "Ionised calcium", href: "/parameters/ionised-calcium", note: "the direct measure of active calcium." },
    { label: "Albumin", href: "/parameters/albumin", note: "the protein this calculator corrects for." },
    { label: "Vitamin D test guide", href: "/blog/vitamin-d-test", note: "vitamin D controls how much calcium you absorb." },
  ],
  sources: [
    "Payne RB, Little AJ, Williams RB, Milner JR. Interpretation of serum calcium in patients with abnormal serum proteins. BMJ. 1973;4(5893):643–646.",
    "Ladenson JH, et al. Failure of total calcium corrected for protein, albumin, and pH to correctly assess free calcium status. J Clin Endocrinol Metab. 1978;46(6):986–993.",
    "Kenny CM, et al. Things we do for no reason: calculating a \"corrected calcium\" level. J Hosp Med. 2021;16(8):499–501.",
  ],
};

export function generateMetadata(): Metadata {
  const url = `${calcBaseUrl()}${C.path}`;
  return {
    title: `Corrected Calcium Calculator — Albumin Adjusted | ${brand.name}`,
    description: C.description,
    keywords: ["corrected calcium calculator", "calcium albumin correction", "corrected calcium formula", "albumin corrected calcium"],
    alternates: { canonical: url },
    openGraph: { title: C.name, description: C.description, url, images: [`${calcBaseUrl()}/og-default.png`] },
  };
}

export default function CorrectedCalciumCalculatorPage() {
  return (
    <CalculatorPageShell c={C} calculator={<CorrectedCalciumCalculator />}>
      <Section title="Usual calcium range">
        <BandsTable
          head={["Result", "mg/dL", "mmol/L"]}
          rows={[
            ["Below the usual range", "Below 8.5", "Below 2.12"],
            ["Usual range", "8.5–10.2", "2.12–2.55"],
            ["Above the usual range", "Above 10.2", "Above 2.55"],
          ]}
        />
      </Section>
      <Section title="How corrected calcium is calculated">
        <Formula
          text={`Corrected Ca (mg/dL) = measured Ca (mg/dL) + 0.8 × (4.0 − albumin g/dL)\n\nExample: calcium 8.0 mg/dL, albumin 3.0 g/dL → 8.0 + 0.8 × 1.0 = 8.8 mg/dL`}
        />
      </Section>
    </CalculatorPageShell>
  );
}
