import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { EgfrCalculator } from "@/components/EgfrCalculator";
import { EGFR_STAGES } from "@/lib/calculators/egfr";
import {
  faqPage,
  breadcrumbList,
  medicalWebPage,
  medicalDevice,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/calculators/egfr";
const NAME = "eGFR Calculator (CKD-EPI 2021)";
const DESCRIPTION =
  "Free eGFR calculator using the race-free CKD-EPI 2021 equation. Enter serum creatinine in mg/dL or μmol/L, your age and sex to see your kidney function stage.";
const LAST_REVIEWED = "2026-11-15";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `eGFR Calculator — CKD-EPI 2021 | ${brand.name}`,
    description: DESCRIPTION,
    keywords: ["egfr calculator", "kidney function calculator", "creatinine egfr calculator india"],
    alternates: { canonical: url },
    openGraph: {
      title: NAME,
      description: DESCRIPTION,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const faqs = [
  {
    q: "What is eGFR?",
    a: "eGFR stands for estimated glomerular filtration rate. It estimates how much blood your kidneys filter each minute. It is worked out from your blood creatinine, your age and your sex, because creatinine alone does not tell the whole story.",
  },
  {
    q: "What is a normal eGFR?",
    a: "An eGFR of 90 or above is stage G1 in the KDIGO guideline. Kidney filtering naturally slows a little with age, so a lower number can be common in older adults. Your lab's printed range and your doctor's view matter more than one calculation.",
  },
  {
    q: "Why does this calculator use CKD-EPI 2021?",
    a: "CKD-EPI 2021 is the current race-free equation. It was built without a race adjustment and is endorsed in the 2024 KDIGO guideline. Older equations used a race factor, which many labs have now dropped.",
  },
  {
    q: "Does a low eGFR mean I have kidney disease?",
    a: "Not on its own. Doctors usually look for a low eGFR or a urine protein finding that lasts for at least 3 months. Dehydration, a recent illness or heavy exercise can also change a single result. Worth discussing with your doctor.",
  },
  {
    q: "Can I use this calculator for a child?",
    a: "No. CKD-EPI 2021 is built for adults aged 18 and over. Children need a different equation, which your child's doctor will use.",
  },
  {
    q: "Is eGFR the same as creatinine?",
    a: "No. Creatinine is the waste product measured in your blood. eGFR is an estimate calculated from that creatinine value, your age and your sex.",
  },
];

export default function EgfrCalculatorPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: NAME,
      description: DESCRIPTION,
      url,
      aboutName: "Estimated glomerular filtration rate (eGFR)",
      aboutType: "MedicalTest",
      lastReviewed: LAST_REVIEWED,
      citation: [
        "Inker LA et al. New creatinine- and cystatin C-based equations to estimate GFR without race. N Engl J Med. 2021;385:1737-1749.",
        "KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. Kidney Int. 2024;105(4S).",
      ],
    }),
    medicalDevice({
      name: NAME,
      description: DESCRIPTION,
      url,
      purpose: "Helps a person understand a serum creatinine result by estimating kidney filtration (eGFR).",
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Calculators", url: `${base}/calculators` },
      { name: "eGFR Calculator", url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14" related={[{ label: "eGFR", href: "/parameters/egfr" }, { label: "Creatinine", href: "/parameters/creatinine" }, { label: "Urea", href: "/parameters/urea" }, { label: "Creatinine test guide", href: "/blog/creatinine-blood-test" }]}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/calculators" className="hover:text-ink">Calculators</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        eGFR Calculator (CKD-EPI 2021)
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Turn your serum creatinine result into an estimated GFR, the number doctors use to describe
        kidney function. Enter creatinine in mg/dL or μmol/L, your age and your sex.
      </p>

      <div className="mt-8">
        <EgfrCalculator />
      </div>

      <p className="mt-4 text-sm text-muted" data-testid="calculator-disclaimer">
        This calculator uses the CKD-EPI 2021 formula. It does not give a diagnosis of kidney
        disease. Talk to your doctor about your result.
      </p>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">eGFR stages (KDIGO 2024)</h2>
        <p className="mt-2 text-sm text-muted">
          The stages describe kidney filtering in mL/min/1.73m². A stage also depends on how long
          the result lasts and on a urine test, so one number is only a starting point.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-muted">
                <th className="py-2 pr-4 font-medium">Stage</th>
                <th className="py-2 pr-4 font-medium">eGFR</th>
                <th className="py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody>
              {EGFR_STAGES.map((s) => (
                <tr key={s.stage} className="border-b border-hairline">
                  <td className="py-2 pr-4 font-medium text-ink">{s.stage}</td>
                  <td className="py-2 pr-4 text-muted">{s.range}</td>
                  <td className="py-2 text-muted">{s.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">How the calculation works</h2>
        <p className="mt-3 leading-relaxed text-muted">
          The CKD-EPI 2021 equation estimates GFR from your creatinine, age and sex. It has no race
          adjustment. The formula is:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-hairline bg-surface p-4 text-xs leading-relaxed text-ink sm:text-sm">
{`eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^−1.200 × 0.9938^Age × 1.012 (if female)

Scr = serum creatinine in mg/dL
κ = 0.7 (female) or 0.9 (male)
α = −0.241 (female) or −0.302 (male)`}
        </pre>
        <p className="mt-3 text-sm text-muted">
          If your report gives creatinine in μmol/L, the calculator divides by 88.4 to convert it to
          mg/dL first.
        </p>
      </section>

      <section className="mt-12 rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-5 sm:p-6" data-testid="calculator-cta">
        <h2 className="font-serif text-xl font-semibold text-ink">See all your kidney markers together</h2>
        <p className="mt-1.5 text-sm text-muted">
          Upload your blood test report to see all your kidney markers together, each one explained
          against your own lab&rsquo;s range.
        </p>
        <Link
          href="/upload"
          className="mt-3 inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your blood test report →
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Related kidney tests</h2>
        <ul className="mt-4 space-y-2 text-muted">
          <li>
            <Link href="/parameters/creatinine" className="font-medium text-brand hover:underline">
              Creatinine
            </Link>{" "}
            — the blood waste product this calculator starts from.
          </li>
          <li>
            <Link href="/parameters/urea" className="font-medium text-brand hover:underline">
              Urea
            </Link>{" "}
            — another waste product kidneys clear, often reported beside creatinine.
          </li>
          <li>
            <Link href="/understand/urea-vs-creatinine" className="font-medium text-brand hover:underline">
              Urea vs creatinine
            </Link>{" "}
            — how the two tests differ and why both are ordered.
          </li>
        </ul>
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

      <div className="mt-10">
        <p className="text-sm text-muted">
          Sources: Inker LA et al.{" "}
          <em>New creatinine- and cystatin C-based equations to estimate GFR without race.</em> N Engl
          J Med. 2021;385:1737–49. KDIGO 2024 Clinical Practice Guideline for the Evaluation and
          Management of Chronic Kidney Disease. Kidney Int. 2024;105(4S).
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </ReadingLayout>
  );
}
