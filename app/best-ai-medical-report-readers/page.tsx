import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { seoYear } from "@/lib/seo/year";
import { planAmountsForDisplay } from "@/lib/payments/plans";
import {
  BEST_READERS_FAQS,
  BEST_READERS_PATH,
  CHECKED_ON,
  READER_TOOLS,
  type ReaderTool,
} from "@/content/compare/best-readers";
import {
  article as articleLd,
  breadcrumbList,
  faqPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

function pageTitle(): string {
  return `Best AI Medical Report Readers (${seoYear()}): 4 Tools Compared`;
}

const DESCRIPTION =
  "ReadMyReport, Wizey, Kantesti and ChatGPT Health compared on price, photo uploads, languages and privacy. Facts checked on each tool's own site.";

/** ReadMyReport's paid price, read from the same table checkout charges from. */
function ourPaidPrice(): string {
  const { amounts } = planAmountsForDisplay();
  const usd = (amounts.USD.monthly / 100).toFixed(2);
  const inr = Math.round(amounts.INR.monthly / 100).toLocaleString("en-IN");
  return `$${usd} or ₹${inr} a month`;
}

function tools(): ReaderTool[] {
  return READER_TOOLS.map((t) => (t.id === "readmyreport" ? { ...t, paid: ourPaidPrice() } : t));
}

export async function generateMetadata(): Promise<Metadata> {
  const url = `${baseUrl()}${BEST_READERS_PATH}`;
  const title = pageTitle();
  return {
    title: `${title} | ${brand.name}`,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title, description: DESCRIPTION, url, images: [`${baseUrl()}/og-default.png`] },
    twitter: { title, description: DESCRIPTION },
  };
}

const ROWS: { key: keyof ReaderTool; label: string }[] = [
  { key: "bestFor", label: "Best for" },
  { key: "free", label: "Free option" },
  { key: "paid", label: "Paid" },
  { key: "uploads", label: "What you can upload" },
  { key: "languages", label: "Languages" },
  { key: "privacy", label: "Privacy" },
];

export default function BestReadersPage() {
  const base = baseUrl();
  const url = `${base}${BEST_READERS_PATH}`;
  const list = tools();
  const h1 = pageTitle();

  const jsonLd = jsonLdString(
    articleLd({ headline: h1, description: DESCRIPTION, url, datePublished: CHECKED_ON }),
    faqPage(BEST_READERS_FAQS),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Best AI medical report readers", url },
    ]),
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">Best AI medical report readers</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {h1}
      </h1>

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="answer-lede">
        An AI medical report reader turns your lab report into plain language. We compared four
        tools on price, uploads, languages and privacy. For Indian lab reports and phone photos,
        we suggest ReadMyReport. For pay-per-report pricing, try Wizey.
      </p>

      <p className="mt-3 rounded-md border border-hairline bg-paper p-3 text-sm text-muted" data-testid="disclosure">
        Full disclosure: we make ReadMyReport. Every other fact was checked on each tool&apos;s own
        website on {CHECKED_ON}. Prices change, so check before you pay.
      </p>

      <section className="mt-12" data-testid="comparison">
        <h2 className="font-serif text-2xl font-semibold text-ink">The four tools side by side</h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="readers-table">
            <thead>
              <tr className="border-b border-hairline text-left">
                <th className="py-3 pr-4 font-medium text-ink"> </th>
                {list.map((t) => (
                  <th key={t.id} scope="col" className="px-3 py-3 font-medium text-ink">{t.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.key} className="border-b border-hairline align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-normal text-ink">{r.label}</th>
                  {list.map((t) => (
                    <td key={t.id} className="px-3 py-3 text-muted" data-testid={`${t.id}-${r.key}`}>
                      {String(t[r.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {list.map((t, i) => (
        <section key={t.id} className="mt-12" data-testid={`tool-${t.id}`}>
          <h2 className="font-serif text-2xl font-semibold text-ink">
            {i + 1}. {t.name}
          </h2>
          <p className="mt-2 text-sm text-muted">Best for: {t.bestFor}</p>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-ink">
            {t.summary.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          {t.id === "readmyreport" ? (
            <p className="mt-4">
              <Link
                href="/analyze"
                className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 text-sm font-medium text-brand-foreground hover:opacity-95"
              >
                Read my report free →
              </Link>
            </p>
          ) : (
            <p className="mt-4 text-sm">
              <a href={t.url} rel="nofollow noopener" target="_blank" className="text-brand hover:underline">
                Visit {t.name}
              </a>
            </p>
          )}
        </section>
      ))}

      <section className="mt-14" data-testid="how-to-choose">
        <h2 className="font-serif text-2xl font-semibold text-ink">How to choose</h2>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-ink">
          <li>Check that it reads the format you have: a PDF, or a photo of a printed report.</li>
          <li>Check that it uses the range printed on your report, not a generic one.</li>
          <li>Read how long it keeps your file, and whether it trains AI on it.</li>
          <li>Try the free option first, with a report you already understand.</li>
        </ul>
      </section>

      <section className="mt-14" data-testid="faq-block">
        <h2 className="font-serif text-2xl font-semibold text-ink">Common questions</h2>
        <dl className="mt-6 space-y-6">
          {BEST_READERS_FAQS.map((f) => (
            <div key={f.q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Related" data-testid="related-links">
        <Link href="/compare" className="text-brand hover:underline">Free vs Pro</Link>
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">How to read a blood test report</Link>
        <Link href="/privacy-first" className="text-brand hover:underline">Privacy</Link>
      </nav>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
