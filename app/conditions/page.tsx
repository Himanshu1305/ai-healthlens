import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { publishedConditionPages, conditionH1 } from "@/content/conditions/data";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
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
      <ul className="mt-8 space-y-3" data-testid="conditions-list">
        {pages.map((p) => (
          <li key={p.slug} className="rounded-xl border border-hairline bg-surface p-4">
            <Link
              href={`/conditions/${p.slug}`}
              data-testid="condition-link"
              className="font-medium text-brand underline underline-offset-4"
            >
              {conditionH1(p)}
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
