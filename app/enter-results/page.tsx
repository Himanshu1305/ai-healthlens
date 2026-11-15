import type { Metadata } from "next";
import Link from "next/link";
import { Upload, FileText, CheckCircle } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/enter-results";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `Enter Your Blood Test Results Online, Free | ${brand.name}`,
    description:
      "Enter or upload your blood test results online for free. Get a plain-language explanation of every value and questions to ask your doctor. No sign-up needed.",
    keywords: [
      "enter blood test results",
      "upload lab report",
      "blood test results online",
      "enter lab results",
      "read blood test results",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: "Enter Your Blood Test Results Online",
      description:
        "Enter or upload your blood test results for a free plain-language explanation.",
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const faqs = [
  {
    q: "How do I enter my blood test results?",
    a: "Upload a photo or PDF of your lab report, or type your results directly. ReadMyReport reads the values and explains each one in plain language.",
  },
  {
    q: "Is it safe to upload my lab report?",
    a: "Yes. Reports are processed securely and never stored permanently. You can read more about how privacy is protected on our privacy page.",
  },
  {
    q: "What blood tests can ReadMyReport explain?",
    a: "ReadMyReport covers common panels including CBC (complete blood count), liver function, kidney function, thyroid (TSH), lipids, blood sugar (HbA1c), and more.",
  },
  {
    q: "Do I need to create an account?",
    a: "No. You can upload and read your results without signing up. Creating a free account lets you save results and track changes over time.",
  },
];

const steps = [
  {
    icon: Upload,
    title: "Upload or enter your report",
    body: "Upload a PDF or photo of your lab report, or type individual values directly.",
  },
  {
    icon: FileText,
    title: "Get a plain-language explanation",
    body: "Every value is explained in simple terms: what it measures, your result, and what the range means.",
  },
  {
    icon: CheckCircle,
    title: "Know what to ask your doctor",
    body: "ReadMyReport highlights values outside the normal range and suggests questions to bring to your next appointment.",
  },
];

export default function EnterResultsPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Enter results", url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        Enter your blood test results online — free
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted" data-testid="enter-results-lede">
        Upload your lab report or type your values and get a clear, plain-language explanation
        of every result. No sign-up required.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/upload"
          data-testid="enter-results-cta-upload"
          className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your report
        </Link>
        <Link
          href="/analyze"
          data-testid="enter-results-cta-analyze"
          className="inline-flex items-center justify-center rounded-md border border-hairline bg-surface px-6 py-3 text-base font-medium text-ink hover:bg-hairline"
        >
          Learn how it works
        </Link>
      </div>

      <section className="mt-14">
        <h2 className="font-serif text-2xl font-semibold text-ink">How to enter your results</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="rounded-lg border border-hairline bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-medium text-muted">Step {i + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">What tests can I enter?</h2>
        <p className="mt-3 leading-relaxed text-muted">
          ReadMyReport covers the most common blood panels ordered in India and internationally,
          including:
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm text-muted sm:grid-cols-3">
          {[
            "Complete blood count (CBC)",
            "Liver function tests",
            "Kidney function tests",
            "Thyroid (TSH, T3, T4)",
            "Blood sugar (HbA1c, FBS)",
            "Lipid panel (cholesterol)",
            "Iron studies",
            "Vitamin B12 and D",
            "Electrolytes",
          ].map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <span className="text-brand" aria-hidden>✓</span>
              {item}
            </li>
          ))}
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
        <Link
          href="/upload"
          className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your report now
        </Link>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
