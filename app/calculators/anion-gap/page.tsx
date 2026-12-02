import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { AnionGapCalculator } from "@/components/SimpleCalculators";
import {
  CalculatorPageShell,
  BandsTable,
  Section,
  Formula,
  calcBaseUrl,
  type CalculatorPageContent,
} from "@/components/CalculatorPageShell";

const C: CalculatorPageContent = {
  path: "/calculators/anion-gap",
  name: "Anion Gap Calculator (with albumin correction)",
  crumb: "Anion Gap Calculator",
  h1: "Anion Gap Calculator",
  intro:
    "Work out the anion gap from the sodium, chloride and bicarbonate on your electrolyte report. Add potassium if your lab includes it, and albumin to see the albumin-corrected value.",
  description:
    "Free anion gap calculator. Enter sodium, chloride and bicarbonate (and optionally potassium and albumin) to calculate the anion gap and albumin-corrected anion gap.",
  aboutName: "Serum anion gap",
  purpose: "Helps a person understand an electrolyte report by calculating the serum anion gap.",
  lastReviewed: "2026-12-01",
  disclaimer:
    "The anion gap is a calculated value and reference ranges differ between labs and analysers. It does not give a diagnosis. Talk to your doctor about your result.",
  ctaTitle: "See your electrolytes explained together",
  ctaBody:
    "Upload your blood test report to see sodium, potassium, chloride and bicarbonate explained together, each against your own lab's range.",
  faqs: [
    {
      q: "What is the anion gap?",
      a: "The anion gap is the difference between the main positively charged salts (sodium, and sometimes potassium) and the main negatively charged ones (chloride and bicarbonate) measured in your blood. It helps doctors work out the cause when the blood is too acidic.",
    },
    {
      q: "What is a normal anion gap?",
      a: "Without potassium, a typical anion gap is about 8–12 mEq/L; with potassium included it is about 12–16 mEq/L. Modern analysers often give lower values, so always compare with your lab's own range.",
    },
    {
      q: "What does a high anion gap mean?",
      a: "A high anion gap usually means extra acids are present in the blood. Common causes include poorly controlled diabetes (ketoacidosis), lactic acid build-up during severe illness, kidney failure, and some poisonings. It is always interpreted by a doctor alongside your symptoms and other tests.",
    },
    {
      q: "Why correct the anion gap for albumin?",
      a: "Albumin carries a negative charge and makes up much of the normal anion gap. When albumin is low — common in liver disease, malnutrition or serious illness — the anion gap can look normal even when acids are present. The correction adds about 2.5 mEq/L for every 1 g/dL that albumin is below 4.0.",
    },
    {
      q: "What does a low anion gap mean?",
      a: "A low anion gap is uncommon. It is most often due to low albumin or a lab measurement issue, and less often to certain blood protein disorders. Your doctor may repeat the test.",
    },
  ],
  related: [
    { label: "Anion gap", href: "/parameters/anion-gap", note: "reference ranges and questions to ask your doctor." },
    { label: "Sodium", href: "/parameters/sodium", note: "the main positively charged salt in the formula." },
    { label: "Chloride", href: "/parameters/chloride", note: "one of the two main negatively charged salts." },
    { label: "Bicarbonate", href: "/parameters/bicarbonate", note: "falls when acid builds up in the blood." },
    { label: "Albumin", href: "/parameters/albumin", note: "used for the albumin-corrected anion gap." },
  ],
  sources: [
    "Kraut JA, Madias NE. Serum anion gap: its uses and limitations in clinical medicine. Clin J Am Soc Nephrol. 2007;2(1):162–174.",
    "Figge J, Jabor A, Kazda A, Fencl V. Anion gap and hypoalbuminemia. Crit Care Med. 1998;26(11):1807–1810.",
    "Emmett M, Narins RG. Clinical use of the anion gap. Medicine (Baltimore). 1977;56(1):38–54.",
  ],
};

export function generateMetadata(): Metadata {
  const url = `${calcBaseUrl()}${C.path}`;
  return {
    title: `Anion Gap Calculator — Albumin Corrected | ${brand.name}`,
    description: C.description,
    keywords: ["anion gap calculator", "anion gap normal range", "corrected anion gap", "high anion gap"],
    alternates: { canonical: url },
    openGraph: { title: C.name, description: C.description, url, images: [`${calcBaseUrl()}/og-default.png`] },
  };
}

export default function AnionGapCalculatorPage() {
  return (
    <CalculatorPageShell c={C} calculator={<AnionGapCalculator />}>
      <Section title="Typical anion gap ranges">
        <p className="mt-2 text-sm text-muted">In mEq/L (the same as mmol/L). Your lab&rsquo;s own range takes priority.</p>
        <BandsTable
          head={["Formula", "Typical range"]}
          rows={[
            ["Without potassium", "8–12"],
            ["With potassium", "12–16"],
          ]}
        />
      </Section>
      <Section title="How the anion gap is calculated">
        <Formula
          text={`Anion gap = Na − (Cl + HCO₃)\nAnion gap (with K) = Na + K − (Cl + HCO₃)\nAlbumin-corrected AG = AG + 2.5 × (4.0 − albumin g/dL)\n\nExample: Na 140, Cl 104, HCO₃ 24 → 140 − (104 + 24) = 12 mEq/L`}
        />
      </Section>
    </CalculatorPageShell>
  );
}
