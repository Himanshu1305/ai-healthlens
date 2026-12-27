import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import {
  GLOSSARY,
  GLOSSARY_PAGE,
  glossaryFaqs,
} from "@/content/glossary/data";
import {
  faqPage,
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata(): Promise<Metadata> {
  const base = baseUrl();
  return {
    title: `${GLOSSARY_PAGE.title} | ${brand.name}`,
    description: GLOSSARY_PAGE.metaDescription,
    alternates: { canonical: `${base}/glossary` },
    openGraph: {
      title: GLOSSARY_PAGE.h1,
      description: GLOSSARY_PAGE.metaDescription,
      url: `${base}/glossary`,
      images: [`${base}/og-default.png`],
    },
  };
}

export default function GlossaryPage() {
  const base = baseUrl();
  const url = `${base}/glossary`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: GLOSSARY_PAGE.h1,
      description: GLOSSARY_PAGE.metaDescription,
      url,
      aboutName: "Lab report terms",
      aboutType: "MedicalWebPage",
      lastReviewed: GLOSSARY_PAGE.lastReviewed,
    }),
    faqPage(glossaryFaqs()),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Glossary", url },
    ]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">Glossary</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {GLOSSARY_PAGE.h1}
      </h1>

      <p className="mt-4 max-w-[72ch] text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {GLOSSARY_PAGE.intro}
      </p>

      <p className="mt-2 text-sm text-muted" data-testid="last-reviewed">
        Last reviewed: {GLOSSARY_PAGE.lastReviewed}
      </p>

      {/* Jump list — each term is its own anchor + long-tail search target. */}
      <nav
        className="mt-8 flex flex-wrap gap-x-3 gap-y-2 rounded-xl border border-hairline bg-surface p-4 text-sm"
        aria-label="Jump to a term"
        data-testid="glossary-jump"
      >
        {GLOSSARY.map((e) => (
          <a key={e.anchor} href={`#${e.anchor}`} className="text-brand hover:underline">
            {e.term}
          </a>
        ))}
      </nav>

      <div className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3" data-testid="glossary-entries">
        {GLOSSARY.map((e) => (
          <section
            key={e.anchor}
            id={e.anchor}
            data-testid={`glossary-entry-${e.anchor}`}
            className="scroll-mt-24"
          >
            <h2 className="font-serif text-xl font-semibold text-ink">{e.question}</h2>
            <p className="mt-2 leading-relaxed text-ink/85">{e.definition}</p>
            {e.source && (
              <p className="mt-1 text-xs text-muted">
                Source: {e.source.document ?? e.source.detail}
                {e.source.year ? ` (${e.source.year})` : ""}
              </p>
            )}
          </section>
        ))}
      </div>

      {/* Internal links (cluster) */}
      <nav
        className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-sm"
        data-testid="glossary-links"
        aria-label="Related"
      >
        <Link href="/parameters" className="text-brand hover:underline">Lab parameters</Link>
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">Reading your report</Link>
        <Link href="/pregnancy" className="text-brand hover:underline">Pregnancy tests</Link>
        <Link href="/how-it-works" className="text-brand hover:underline">How it works</Link>
      </nav>

      <section
        data-testid="glossary-cta"
        className="mt-12 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">Understand your own report</h2>
        <p className="mt-1 text-sm text-muted">
          Upload a lab report and get a plain-language reading of every value.
        </p>
        <Link
          href="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Analyse your report
        </Link>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
