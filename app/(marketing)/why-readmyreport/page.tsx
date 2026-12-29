import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

/**
 * app/(marketing)/why-readmyreport/page.tsx — OVERNIGHT Phase 8. An INDEXED page
 * (N6) that names ChatGPT and Gemini explicitly (N3/N4) and compares them to
 * ReadMyReport on the dimensions that matter for a lab report. Every claim is
 * verifiable; the training-prohibition claim links to Google's published API
 * terms. The "honest section" states plainly what we will NOT claim. Bold, not
 * dishonest.
 */
const GEMINI_TERMS = "https://ai.google.dev/gemini-api/terms";

export async function generateMetadata(): Promise<Metadata> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const title = "Why ReadMyReport beats ChatGPT and Gemini for lab results";
  const description =
    "ChatGPT sees your name and doctor. Gemini may train on your submissions. ReadMyReport strips your identity, deletes your file in seconds, and checks your values against your own lab's range — not a chatbot's training data.";
  return {
    title,
    description,
    alternates: { canonical: `${base}/why-readmyreport` },
    openGraph: {
      title,
      description,
      url: `${base}/why-readmyreport`,
      images: [`${base}/og-default.png`],
    },
    twitter: {
      title,
      description,
    },
  };
}

/** One comparison row. The ReadMyReport training cell carries the verify link. */
interface Row {
  feature: string;
  chatgpt: string;
  gemini: string;
  rmr: string;
  rmrVerify?: boolean;
}
const ROWS: Row[] = [
  {
    feature: "What the AI sees",
    chatgpt: "Your full document — name, address, doctor, hospital ID",
    gemini: "Your full document",
    rmr: "An age band, sex, and the numbers. Never your name.",
  },
  {
    feature: "Training on your data",
    chatgpt: "May be used to train models on the consumer tier",
    gemini: "May be used to train models on the free tier",
    rmr: "Contractually prohibited. We use Google's paid business API.",
    rmrVerify: true,
  },
  {
    feature: "Your file after upload",
    chatgpt: "No deletion guarantee",
    gemini: "No deletion guarantee",
    rmr: "Deleted within seconds by default",
  },
  {
    feature: "Reference ranges",
    chatgpt: "Estimated from training data — not your lab's ranges",
    gemini: "Estimated from training data",
    rmr: "Checked against the range printed on your own report",
  },
  {
    feature: "Critical value safety",
    chatgpt: "No dedicated safety layer",
    gemini: "No dedicated safety layer",
    rmr: "Detected in code, leads with an urgent-care message",
  },
  {
    feature: "Your history",
    chatgpt: "No memory of previous reports",
    gemini: "No memory of previous reports",
    rmr: "Tracked across reports over time",
  },
  {
    feature: "Ask Meera",
    chatgpt: "Generic answers",
    gemini: "Generic answers",
    rmr: "A health guide who has read your actual report",
  },
];

function VerifyLink() {
  return (
    <>
      {" "}
      <a
        href={GEMINI_TERMS}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="gemini-terms-link"
        className="font-medium text-brand hover:underline"
      >
        Verify yourself →
      </a>
    </>
  );
}

const HONEST = [
  "We won't say we're HIPAA compliant — that's a US framework. We operate under India's DPDP Act.",
  "We won't claim ChatGPT or Gemini are unsafe — they are remarkable tools, just not designed for this.",
  "We won't claim perfect security — no online service can.",
];

export default async function WhyReadMyReportPage() {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Why ReadMyReport beats ChatGPT and Gemini for lab results",
    url: `${base}/why-readmyreport`,
    isPartOf: { "@type": "WebSite", name: brand.name, url: base },
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <BreadcrumbJsonLd trail={[["Why ReadMyReport", "/why-readmyreport"]]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero + calls to action side by side on desktop */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Your lab report deserves better than a chatbot.
          </h1>
          <p className="pt-2 text-lg text-muted">
            ChatGPT and Gemini are remarkable tools. But they were not built for lab
            reports — and the differences matter.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Link
          href="/privacy-first"
          data-testid="why-privacy-link"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          See exactly how ReadMyReport protects your data →
        </Link>
        <Link
          href="/security"
          data-testid="why-security-link"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-hairline px-5 py-3 text-sm font-medium text-ink hover:border-ink/40"
        >
          Read our security practices →
        </Link>
        <Link
          href="/upload"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-hairline px-5 py-3 text-sm font-medium text-ink hover:border-ink/40"
        >
          Try it free — your first two reports are free
        </Link>
        </div>
      </div>

      {/* Comparison — a real <table> for desktop + AI extraction; a card layout on
          mobile so nothing overflows at 390px. */}
      <section className="rounded-2xl border border-hairline bg-surface px-4 py-2 sm:px-5" data-testid="why-comparison" aria-label="ReadMyReport compared with ChatGPT and Gemini">
        {/* Desktop table */}
        <div className="hidden sm:block">
          <table className="w-full border-collapse text-sm" data-testid="why-table">
            <thead>
              <tr className="border-b border-hairline text-left align-bottom">
                <th className="py-3 pr-4 font-medium text-ink"></th>
                <th className="px-3 py-3 font-medium text-ink">ChatGPT</th>
                <th className="px-3 py-3 font-medium text-ink">Gemini (free)</th>
                <th className="px-3 py-3 font-medium text-brand">ReadMyReport</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.feature} className="border-b border-hairline align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-semibold text-ink">{r.feature}</th>
                  <td className="px-3 py-3 text-muted">{r.chatgpt}</td>
                  <td className="px-3 py-3 text-muted">{r.gemini}</td>
                  <td className="px-3 py-3 text-ink">
                    {r.rmr}
                    {r.rmrVerify && <VerifyLink />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="space-y-4 sm:hidden" data-testid="why-cards">
          {ROWS.map((r) => (
            <div key={r.feature} className="rounded-xl border border-hairline bg-surface p-4">
              <p className="font-semibold text-ink">{r.feature}</p>
              <dl className="mt-2 space-y-1.5 text-sm">
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-muted">ChatGPT</dt>
                  <dd className="text-ink/80">{r.chatgpt}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-muted">Gemini (free)</dt>
                  <dd className="text-ink/80">{r.gemini}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 font-medium text-brand">ReadMyReport</dt>
                  <dd className="text-ink">
                    {r.rmr}
                    {r.rmrVerify && <VerifyLink />}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Why this matters — a real example */}
        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-2xl font-semibold text-ink">Why this matters — a real example</h2>
        <p className="text-ink">
          {"You paste your blood test into ChatGPT. It sees your name, your doctor's name, your hospital ID, and your date of birth — everything printed on the report. It estimates whether your values are high or low from its training data, which may not match your lab's specific ranges. And on the free tier, that submission may be used to improve the model."}
        </p>
          <p className="text-ink">
          {"ReadMyReport strips your identity before analysis. It checks your values against the ranges your lab printed — not a model's approximation. And Google's paid API terms prohibit training on your data."}
        </p>

        </section>

        {/* Three concrete, verifiable examples (N3 — every figure/format is real).
            The HbA1c and platelet examples link to the parameter pages that explain
            them (Task 13 internal-linking invariant 5). */}
        <section className="flex flex-col gap-3" aria-label="Three examples">
          <h2 className="font-serif text-2xl font-semibold text-ink">Three examples</h2>
        <div className="flex flex-col gap-3" data-testid="why-examples">
          <div className="rounded-xl border border-hairline bg-surface p-4" data-testid="example-identity">
            <p className="text-ink">
              {"You paste a 14-page report into ChatGPT. It sees your name, your doctor's name and your patient ID, and estimates your cholesterol range from training data. On ReadMyReport a PDF's name never reaches the AI (a photo is read only to copy what is printed on it, and names are blanked out before anything is explained), and your cholesterol is checked against the range your specific lab printed."}
            </p>
          </div>
          <div className="rounded-xl border border-hairline bg-surface p-4" data-testid="example-hba1c">
            <p className="text-ink">
              {"ChatGPT may not know your lab's HbA1c range. ReadMyReport read it straight from your report: 0–5.7%."}{" "}
              <Link href="/parameters/hba1c" className="font-medium text-brand hover:underline">
                See how we read HbA1c →
              </Link>
            </p>
          </div>
          <div className="rounded-xl border border-hairline bg-surface p-4" data-testid="example-platelet">
            <p className="text-ink">
              {"Your platelet count shows 1.5–4.0 Lakhs/cumm. ChatGPT doesn't recognise that Indian format. ReadMyReport parsed it correctly."}{" "}
              <Link href="/parameters/platelet-count" className="font-medium text-brand hover:underline">
                See how we read platelet count →
              </Link>
            </p>
          </div>
        </div>
        </section>

        <div className="flex flex-col gap-4">
          {/* The honest section — builds trust */}
          <section className="rounded-2xl border border-hairline bg-surface p-5" data-testid="why-honest">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
              <ShieldCheck className="size-5 text-brand" aria-hidden />
              {"What we won't claim"}
            </h2>
        <ul className="space-y-2.5 pt-3">
          {HONEST.map((h) => (
            <li key={h} className="text-ink">{h}</li>
          ))}
        </ul>
          </section>

          {/* NIGHT23 Task 35 — lab-agnostic + no-test-selling positioning, mirrored
              from the homepage so the claim is consistent wherever we compare. */}
          <section className="rounded-2xl border border-hairline bg-surface p-5" data-testid="why-positioning">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Built around your lab, not ours
            </h2>
        <ul className="space-y-2.5 pt-3 text-ink">
          <li>
            We read any lab&apos;s report and check every value against that same
            lab&apos;s printed reference range. We are not tied to one laboratory.
          </li>
          <li>
            We do not sell lab tests and we do not earn commission on any test.
            Nothing here is an ad for a test you should buy.
          </li>
        </ul>
          </section>
        </div>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}
