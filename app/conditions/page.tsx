import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { publishedConditionPages, conditionH1 } from "@/content/conditions/data";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "Blood tests by condition";
const META =
  "Which blood tests a doctor commonly uses when evaluating conditions such as diabetes, thyroid disorders, anaemia and fatty liver — why they are ordered and what they can and cannot tell you.";

export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/conditions` },
};

export default function ConditionsIndex() {
  const base = baseUrl();
  const pages = publishedConditionPages();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Conditions", url: `${base}/conditions` },
    ]),
  );
  return (
    <div className="px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Blood tests by condition
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        These pages explain which blood tests a doctor commonly uses when evaluating a condition,
        why they are read together, and what they can and cannot tell you. They are educational and
        never a diagnosis.
      </p>
      {/* Card grid (same card style as /languages): 1 col mobile, 2 tablet, 3 desktop. */}
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="conditions-list">
        {pages.map((p) => (
          <li key={p.slug} data-testid="condition-card" data-slug={p.slug}>
            <Link
              href={`/conditions/${p.slug}`}
              data-testid="condition-link"
              aria-label={conditionH1(p)}
              className="flex h-full flex-col rounded-xl border border-hairline bg-surface p-5 hover:border-brand/40"
            >
              <p className="text-lg font-semibold text-ink" data-testid="condition-card-title">
                {cap(p.label)}
              </p>
              <p className="mt-1 text-sm text-muted" data-testid="condition-card-description">
                Commonly used tests: {p.tests.slice(0, 4).map((t) => t.label).join(", ")}
              </p>
              <p className="mt-auto pt-3 text-sm font-medium text-brand">See the tests →</p>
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
