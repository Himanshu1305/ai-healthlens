import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { isPublished } from "@/lib/publish";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { ML_GLOSSARY, ML_GLOSSARY_PAGE } from "@/content/i18n/ml-glossary";
import {
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/ml/glossary";

export function generateMetadata(): Metadata {
  const p = ML_GLOSSARY_PAGE;
  const url = `${baseUrl()}${PATH}`;
  return {
    title: p.title,
    description: p.metaDescription,
    alternates: {
      canonical: url,
      languages: { ml: url, en: `${baseUrl()}/glossary` },
    },
    openGraph: {
      title: p.h1,
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default function MlGlossaryPage() {
  const p = ML_GLOSSARY_PAGE;
  // Staging content (pending native-speaker review) 404s in production.
  if (!isPublished(p)) notFound();
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: p.h1,
      description: p.metaDescription,
      url,
      aboutName: "Blood test terms in Malayalam",
      aboutType: "MedicalWebPage",
      lastReviewed: p.lastReviewed,
    }),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Malayalam", url: `${base}/ml/parameters` },
      { name: p.h1, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14" lang="ml">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/ml/parameters" className="hover:text-ink">മലയാളം</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {p.h1}
      </h1>
      <p className="mt-4 leading-relaxed text-muted">{p.intro}</p>

      <p className="mt-2 text-sm text-muted">
        <Link href="/glossary" className="text-brand hover:underline">
          English glossary →
        </Link>
      </p>

      <dl className="mt-10 space-y-8">
        {ML_GLOSSARY.map((entry) => (
          <div key={entry.anchor} id={entry.anchor} className="border-b border-hairline pb-6">
            <dt className="font-serif text-xl font-semibold text-ink">
              {entry.termMl}
              {entry.aka && (
                <span className="ml-2 text-base font-normal text-muted">({entry.aka})</span>
              )}
              <span className="ml-2 text-sm font-normal text-muted">— {entry.termEn}</span>
            </dt>
            <dd className="mt-2 leading-relaxed text-muted">{entry.definitionMl}</dd>
          </div>
        ))}
      </dl>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
