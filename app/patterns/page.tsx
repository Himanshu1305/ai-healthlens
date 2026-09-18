import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { publishedPatternPages, patternH1 } from "@/content/patterns/data";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "Blood test patterns — what combinations of results mean";
const META =
  "Plain-language pages on common blood test patterns — such as low haemoglobin with low MCV — explaining why doctors read the values together and what each combination can and cannot tell you.";

export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/patterns` },
};

export default function PatternsIndex() {
  const base = baseUrl();
  const pages = publishedPatternPages();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Patterns", url: `${base}/patterns` },
    ]),
  );
  return (
    <div className="px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Blood test patterns
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        When two or three values move together, doctors read them as a pattern. These pages explain
        the most common combinations — why the values are read together, and what each pattern can
        and cannot tell you. They are educational, never a diagnosis.
      </p>
      {/* Card grid (same card style as /languages): 1 col mobile, 2 tablet, 3 desktop. */}
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="patterns-list">
        {pages.map((p) => (
          <li key={p.slug} data-testid="pattern-card" data-slug={p.slug}>
            <Link
              href={`/patterns/${p.slug}`}
              data-testid="pattern-link"
              aria-label={patternH1(p)}
              className="flex h-full flex-col rounded-xl border border-hairline bg-surface p-5 hover:border-brand/40"
            >
              <p className="text-lg font-semibold text-ink" data-testid="pattern-card-title">
                {p.params.map((x) => `${cap(x.direction)} ${x.label}`).join(" + ")}
              </p>
              <p className="mt-1 text-sm text-muted" data-testid="pattern-card-description">
                {cap(p.patternName)}
              </p>
              <p className="mt-auto pt-3 text-sm font-medium text-brand">Read the pattern →</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
