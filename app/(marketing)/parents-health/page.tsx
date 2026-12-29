import type { Metadata } from "next";
import Link from "next/link";
import { Users, LineChart, FileText, Languages, ShieldCheck, ListChecks } from "lucide-react";
import { brand } from "@/lib/brand";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { faqPage, jsonLdString } from "@/lib/seo/jsonld";
import { planAmountsForDisplay } from "@/lib/payments/plans";

/**
 * app/(marketing)/parents-health/page.tsx — Dec 2026, membership Phase 1:
 * "Care for your family's health, from anywhere". Indexed marketing page aimed at
 * people who look after a parent's or partner's reports — including Indians
 * abroad looking after parents in India. Every feature named here exists today
 * (Pro: up to 4 family members, per-person history and comparison, doctor PDF,
 * question notebook, permission attestation on upload). No invented claims.
 */

function base(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "Look after your family's health reports, from anywhere";
const DESCRIPTION =
  "Keep your parents' and family's lab reports in one place. Each report explained in plain language, compared over time, with questions ready for their doctor. Up to 4 family members on Pro.";

const FAQS = [
  {
    q: "Can I keep my parents' reports in my account?",
    a: "Yes. On Pro you can add up to 4 family members. Each person gets their own history, so their results are never mixed with yours. When you upload someone else's report, we ask you to confirm you have their permission.",
  },
  {
    q: "My parents live in India and I live abroad. Does that work?",
    a: "Yes. Ask them or a sibling to send a photo or PDF of the report on WhatsApp or email, then upload it here from wherever you are. You can pay in rupees or US dollars.",
  },
  {
    q: "Can I see how a parent's results changed since the last test?",
    a: "Yes. Once a person has two or more reports, you can compare them side by side, one row per test, each against the range that lab printed.",
  },
  {
    q: "Can I share the results with their doctor?",
    a: "Yes. Each report has a one-page summary PDF for the doctor, and you can save the questions you want to ask into a notebook and tick them off at the visit.",
  },
  {
    q: "Is this a diagnosis?",
    a: "No. ReadMyReport explains results in plain language and helps you prepare questions. Only their doctor can say what the results mean for them.",
  },
];

export function generateMetadata(): Metadata {
  const url = `${base()}/parents-health`;
  return {
    title: `${TITLE} | ${brand.name}`,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title: TITLE, description: DESCRIPTION, url, images: [`${base()}/og-default.png`] },
    twitter: { title: TITLE, description: DESCRIPTION },
  };
}

const FEATURES = [
  {
    icon: Users,
    title: "Everyone in one place",
    body: "Add up to 4 family members on Pro. Each person has their own reports and history.",
  },
  {
    icon: LineChart,
    title: "See what changed",
    body: "Compare a parent's latest report with the last ones, side by side, against each lab's own range.",
  },
  {
    icon: ListChecks,
    title: "Questions for their doctor",
    body: "Save the questions that matter and tick them off at the appointment, so nothing gets forgotten.",
  },
  {
    icon: FileText,
    title: "A one-page summary for the doctor",
    body: "Download a clear summary of each report to share at the visit or on a video call.",
  },
  {
    icon: Languages,
    title: "In the language they read",
    body: "Test guides in 10 languages, including Hindi, Tamil, Telugu, Kannada, Malayalam and Bengali.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    body: "The original file is deleted within seconds of being read. Their data is never sold and never used for ads.",
  },
];

export default function FamilyHealthPage() {
  const { amounts } = planAmountsForDisplay();
  const usd = (amounts.USD.monthly / 100).toFixed(2);
  const inr = Math.round(amounts.INR.monthly / 100).toLocaleString("en-IN");

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6" data-testid="parents-health-page">
      <BreadcrumbJsonLd trail={[["Parents' health", "/parents-health"]]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqPage(FAQS)) }} />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{TITLE}</h1>
      <p className="mt-4 max-w-[72ch] text-lg leading-relaxed text-ink">
        When a parent&apos;s report arrives, you want to know what it says — even if you are in another city or another
        country. ReadMyReport keeps the whole family&apos;s reports in one place, explains each one in plain language, and
        shows what changed since the last test.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/analyze"
          className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Upload a report free →
        </Link>
        <Link
          href="/pricing"
          className="inline-flex min-h-11 items-center rounded-md border border-hairline bg-surface px-4 text-sm font-medium text-ink hover:border-brand/50"
        >
          See Pro (from ${usd} or ₹{inr} a month)
        </Link>
      </div>

      <section className="mt-12" data-testid="family-features">
        <h2 className="font-serif text-2xl font-semibold text-ink">What you get</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="rounded-xl border border-hairline bg-surface p-5">
              <f.icon className="size-5 text-brand" aria-hidden />
              <h3 className="mt-3 font-medium text-ink">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-x-10 lg:grid-cols-2">
      <section className="mt-12" data-testid="family-how">
        <h2 className="font-serif text-2xl font-semibold text-ink">How it works for a parent far away</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-ink">
          <li>Your parent or a sibling sends you a photo or PDF of the report.</li>
          <li>You upload it under their name. We ask you to confirm you have their permission.</li>
          <li>Every value is checked against the range their lab printed, and explained in plain language.</li>
          <li>You compare it with their last report and save questions for their doctor.</li>
          <li>You share the one-page summary before the appointment or on a video call.</li>
        </ol>
      </section>

      <section className="mt-12" data-testid="faq-block">
        <h2 className="font-serif text-2xl font-semibold text-ink">Common questions</h2>
        <dl className="mt-6 space-y-6">
          {FAQS.map((f) => (
            <div key={f.q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      </div>

      <nav className="mt-10 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Related">
        <Link href="/annual-blood-test-review" className="text-brand hover:underline">Annual blood test review</Link>
        <Link href="/calculators/biological-age" className="text-brand hover:underline">Biological age calculator</Link>
        <Link href="/privacy-first" className="text-brand hover:underline">Privacy</Link>
      </nav>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
