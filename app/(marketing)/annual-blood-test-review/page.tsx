import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { faqPage, breadcrumbList, webPage, jsonLdString } from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

/**
 * app/(marketing)/annual-blood-test-review/page.tsx — SEO Sprint 1 (A.3).
 *
 * The PUBLIC, indexed explainer for the annual review feature. The signed-in
 * feature itself lives at /annual-review (app/(app)/annual-review, noindex,
 * login-gated). Two routes cannot share one URL, so this page uses its own path.
 * Target queries: "annual blood test review india", "yearly blood test
 * comparison", "track blood test results over time".
 */
function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/annual-blood-test-review";
const TITLE = "Your Annual Blood Test Review";
const DESCRIPTION =
  "Compare your blood test reports across the year and see which values moved and which stayed steady. A plain-language annual review for people in India and beyond.";
const LAST_REVIEWED = "2026-11-15";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `${TITLE} — Track Results Over Time | ${brand.name}`,
    description: DESCRIPTION,
    keywords: [
      "annual blood test review india",
      "yearly blood test comparison",
      "track blood test results over time",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
    twitter: {
      title: TITLE,
      description: DESCRIPTION,
    },
  };
}

const faqs = [
  {
    q: "How many reports do I need?",
    a: "You need at least 2 reports to compare. With 3 or more, the review can describe a fuller pattern over time. Reports from different labs can be compared, because each value is read against the range printed on its own report.",
  },
  {
    q: "What trends does it show?",
    a: "It shows which values moved up or down between your reports, and which stayed steady. It also shows how many questions your reports raised for your doctor. It never gives you a single health score.",
  },
  {
    q: "Is this for diagnosed conditions only?",
    a: "No. It works for anyone who has more than one blood test report, including routine yearly check-ups. People managing a long-term condition often use it to see how results change between visits.",
  },
  {
    q: "Does the annual review replace my doctor's advice?",
    a: "No. It is informational only. It helps you see your results side by side so you can have a better conversation with your doctor.",
  },
];

const trend = [
  { label: "Report 1", date: "January", value: "10.2" },
  { label: "Report 2", date: "June", value: "11.4" },
  { label: "Report 3", date: "December", value: "12.1" },
];

export default function AnnualBloodTestReviewPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    webPage({
      name: TITLE,
      description: DESCRIPTION,
      url,
      dateModified: LAST_REVIEWED,
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: TITLE, url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <span>Annual review</span>
      </nav>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
          {TITLE}
        </h1>
        <span
          data-testid="annual-pro-tag"
          className="rounded-full border border-brand bg-brand-wash px-3 py-1 text-xs font-medium text-brand"
        >
          Pro feature
        </span>
      </div>

      <p className="mt-4 text-lg leading-relaxed text-muted" data-testid="annual-lede">
        One blood test is a snapshot. An annual review puts your reports from the year side by side,
        so you can see what changed, what stayed steady, and what is worth asking your doctor about.
      </p>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">What an annual review does</h2>
        <ul className="mt-4 space-y-3 text-muted">
          <li>
            <span className="font-medium text-ink">Compares your reports.</span> Every value is lined
            up across your reports from the past 12 months.
          </li>
          <li>
            <span className="font-medium text-ink">Spots trends.</span> You see which values moved
            up, which moved down, and which stayed steady.
          </li>
          <li>
            <span className="font-medium text-ink">Respects each lab&rsquo;s range.</span> Each result
            is read against the range printed on its own report, so a change of lab does not confuse
            the picture.
          </li>
          <li>
            <span className="font-medium text-ink">Keeps it honest.</span> There is no made-up health
            score. You get the facts from your own reports.
          </li>
        </ul>
      </section>

      <section className="mt-10" data-testid="annual-trend-example">
        <h2 className="font-serif text-2xl font-semibold text-ink">A trend, in plain words</h2>
        <p className="mt-2 text-sm text-muted">
          An illustration, not a real person&rsquo;s results. Here is how one value, haemoglobin
          (the protein that carries oxygen), could look across a year.
        </p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {trend.map((r, i) => (
            <li key={r.label} className="rounded-xl border border-hairline bg-surface p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                {r.label} · {r.date}
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                {r.value} <span className="text-sm font-normal text-muted">g/dL</span>
              </p>
              {i < trend.length - 1 && (
                <p className="mt-1 text-xs text-muted" aria-hidden>
                  then →
                </p>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-ink">
          Report 1 → Report 2 → Report 3: haemoglobin moving from 10.2 → 11.4 → 12.1 g/dL. A single
          report cannot show you that direction. Three reports can.
        </p>
        <p className="mt-3 text-sm text-muted">
          Whether a number is in range always depends on your own lab&rsquo;s printed range. Worth
          discussing with your doctor.
        </p>
      </section>

      <section
        className="mt-10 rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-5 sm:p-6"
        data-testid="annual-cta"
      >
        <h2 className="font-serif text-xl font-semibold text-ink">Start tracking your results</h2>
        <p className="mt-1.5 text-sm text-muted">
          Your first 2 reports are free to upload and read. The annual review is part of Pro, once
          you have reports to compare.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/upload"
            className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            Upload your first report to start tracking →
          </Link>
          <Link
            href="/pricing"
            className="inline-flex min-h-11 items-center rounded-md border border-brand px-5 py-3 text-sm font-medium text-brand hover:bg-brand/5"
          >
            See Pro plans
          </Link>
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

      <p className="mt-8 text-sm text-muted">
        Want to learn what a single value means first? Browse the{" "}
        <Link href="/parameters" className="text-brand hover:underline">
          blood test parameter guides
        </Link>
        , or read{" "}
        <Link href="/learn" className="text-brand hover:underline">
          how to read your report
        </Link>
        .
      </p>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </ReadingLayout>
  );
}
