import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { A1cCalculator } from "@/components/A1cCalculator";
import {
  faqPage,
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/calculators/a1c";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `A1C Calculator — Convert A1C ↔ Blood Glucose (mg/dL) | ${brand.name}`,
    description:
      "Free A1C calculator: convert HbA1c % to average blood glucose in mg/dL, or enter a glucose value (e.g. 126 mg/dL) to find the equivalent A1C. Based on ADA 2024 guidelines.",
    keywords: [
      "A1C calculator",
      "glucose to A1C",
      "mg/dL to A1C",
      "HbA1c calculator",
      "A1C to eAG",
      "blood sugar to A1C",
      "126 mg/dl to a1c",
      "140 glucose to a1c",
      "A1C converter",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: "A1C ↔ Blood Glucose Calculator",
      description:
        "Convert A1C % to blood glucose mg/dL, or enter a glucose value to find its A1C equivalent. Free, based on ADA 2024 guidelines.",
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const faqs = [
  {
    q: "What is the formula to convert A1C to blood glucose (mg/dL)?",
    a: "The ADA formula is: eAG (mg/dL) = (28.7 × A1C%) − 46.7. For example, an A1C of 6.5% equals approximately 140 mg/dL. To convert to mmol/L, divide by 18.016. This formula comes from Nathan et al. (Diabetes Care, 2008).",
  },
  {
    q: "How do I convert a blood glucose value (mg/dL) to an A1C?",
    a: "Use the reverse formula: A1C% = (blood glucose mg/dL + 46.7) ÷ 28.7. For example, 126 mg/dL corresponds to an A1C of about 5.9%. This calculator's 'eAG → A1C' tab does this conversion instantly.",
  },
  {
    q: "What A1C does 126 mg/dL equal?",
    a: "Using the ADA formula: A1C = (126 + 46.7) ÷ 28.7 ≈ 6.0%. A fasting glucose of 126 mg/dL is the threshold for a diabetes diagnosis — but note that one reading alone is not a diagnosis; your doctor will confirm with an A1C or repeat glucose test.",
  },
  {
    q: "What A1C does 140 mg/dL equal?",
    a: "140 mg/dL corresponds to approximately A1C 6.5%, which is at the threshold for the diabetes range per ADA 2024 guidelines. However, the eAG value represents a 2–3 month average, not a single reading.",
  },
  {
    q: "What is a normal A1C?",
    a: "For adults without diabetes, a normal A1C is below 5.7%. A result of 5.7–6.4% is considered prediabetes. A result of 6.5% or higher on two separate tests is in the diabetes range. These are ADA 2024 thresholds.",
  },
  {
    q: "What is eAG?",
    a: "eAG stands for estimated average glucose. It is a way of expressing your A1C in the same units (mg/dL or mmol/L) as a blood glucose meter, so it is easier to compare with day-to-day readings.",
  },
  {
    q: "Is eAG the same as fasting blood sugar?",
    a: "No. eAG reflects your average blood glucose over the past 2–3 months (the lifespan of a red blood cell). Fasting blood sugar is a snapshot of your glucose at one point in time after you have not eaten.",
  },
];

export default function A1cCalculatorPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: "A1C ↔ Blood Glucose Calculator",
      description:
        "Free A1C and blood glucose converter based on ADA 2024 guidelines. Convert A1C to mg/dL or mg/dL to A1C.",
      url,
      aboutName: "HbA1c",
      aboutType: "MedicalWebPage",
      lastReviewed: "2026-11-12",
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Calculators", url: `${base}/calculators` },
      { name: "A1C Calculator", url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14" related={[{ label: "HOMA-IR calculator", href: "/calculators/homa-ir" }, { label: "HbA1c", href: "/parameters/hba1c" }, { label: "Fasting glucose", href: "/parameters/fasting-glucose" }, { label: "HbA1c test guide", href: "/blog/hba1c-test" }]}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <span>Calculators</span>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        A1C ↔ Blood Glucose Calculator
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Convert your HbA1c (%) to an estimated average glucose (eAG) in mg/dL or mmol/L — or
        enter a blood glucose value to find its A1C equivalent. Based on the ADA formula
        (Nathan et al., 2008).
      </p>
      <div className="mt-4 rounded-lg border border-hairline bg-surface px-4 py-3 text-sm text-muted">
        <strong className="text-ink">Quick conversions:</strong>{" "}
        126 mg/dL ≈ A1C 6.0% · 140 mg/dL ≈ A1C 6.5% · 180 mg/dL ≈ A1C 7.9% · A1C 7% ≈ 154 mg/dL
      </div>

      <div className="mt-8">
        <A1cCalculator />
      </div>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">A1C interpretation table</h2>
        <p className="mt-2 text-sm text-muted">Based on ADA 2024 Standards of Care in Diabetes.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-hairline text-left text-muted">
                <th className="py-2 pr-4 font-medium">A1C (%)</th>
                <th className="py-2 pr-4 font-medium">eAG (mg/dL)</th>
                <th className="py-2 pr-4 font-medium">eAG (mmol/L)</th>
                <th className="py-2 font-medium">Interpretation</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["< 5.7", "< 117", "< 6.5", "Normal"],
                ["5.7–6.4", "117–137", "6.5–7.6", "Prediabetes"],
                ["≥ 6.5", "≥ 140", "≥ 7.8", "Diabetes range"],
                ["≤ 7.0 (if diagnosed)", "≤ 154", "≤ 8.6", "ADA treatment target"],
              ].map(([a1c, mgdl, mmol, interp]) => (
                <tr key={a1c} className="border-b border-hairline">
                  <td className="py-2 pr-4 text-ink">{a1c}</td>
                  <td className="py-2 pr-4 text-muted">{mgdl}</td>
                  <td className="py-2 pr-4 text-muted">{mmol}</td>
                  <td className="py-2 text-muted">{interp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 rounded-lg border border-hairline bg-surface p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Have a full blood test report?
        </h2>
        <p className="mt-2 leading-relaxed text-muted">
          Upload your lab report and get a plain-language explanation of every value — not just
          A1C, but your full CBC, kidney function, liver panel, lipids, and more. No sign-up
          required.
        </p>
        <Link
          href="/upload"
          className="mt-4 inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Upload your report — it&apos;s free
        </Link>
      </div>

      <div className="mt-10">
        <p className="text-sm text-muted">
          Source: Nathan DM et al.{" "}
          <em>Translating the A1C assay into estimated average glucose values.</em>{" "}
          Diabetes Care. 2008;31(8):1473–8.
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </ReadingLayout>
  );
}
