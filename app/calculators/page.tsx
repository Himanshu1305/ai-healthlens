import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { CALCULATORS } from "@/lib/calculators/registry";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}


export function generateMetadata(): Metadata {
  const base = baseUrl();
  return {
    title: `Health Calculators | ${brand.name}`,
    description:
      "Free health calculators for understanding lab results — A1C to average glucose, eGFR kidney function, cholesterol ratios, BMI, HOMA-IR, anion gap and corrected calcium.",
    alternates: { canonical: `${base}/calculators` },
    openGraph: {
      title: `Health Calculators | ${brand.name}`,
      description:
        "Free health calculators for understanding lab results — A1C to average glucose, eGFR kidney function, cholesterol ratios and more.",
      url: `${base}/calculators`,
      images: [`${base}/og-default.png`],
    },
  };
}

export default function CalculatorsIndexPage() {
  const base = baseUrl();

  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Calculators", url: `${base}/calculators` },
    ]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Health Calculators
      </h1>
      <p className="mt-2 text-lg text-muted">
        Free tools for converting and understanding your lab results.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CALCULATORS.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/calculators/${c.slug}`}
              className="block h-full rounded-xl border border-hairline bg-surface p-5 hover:border-brand/50"
            >
              <span className="font-serif text-lg font-semibold text-ink">{c.title}</span>
              <span className="mt-1 block text-sm text-muted">{c.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
