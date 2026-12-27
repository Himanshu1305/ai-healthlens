import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { SYSTEM_SLUGS, BODY_SYSTEMS, type SystemSlug } from "@/content/systems/taxonomy";
import {
  parametersForSystem,
  systemSummary,
  patternsForSystem,
  conditionsForSystem,
} from "@/content/systems/data";
import { breadcrumbList, medicalWebPage, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const isSystem = (s: string): s is SystemSlug => (SYSTEM_SLUGS as readonly string[]).includes(s);

export function generateStaticParams() {
  return SYSTEM_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isSystem(slug)) return {};
  const s = BODY_SYSTEMS[slug];
  const url = `${baseUrl()}/systems/${slug}`;
  return {
    title: `${s.name} — lab tests explained | ${brand.name}`,
    description: `${s.description} Browse the tests in the ${s.name.toLowerCase()} group, each explained in plain language.`.slice(0, 155),
    alternates: { canonical: url },
  };
}

/** NIGHT1B Task 10 — a body-system hub. Primaries first, then cross-listed
 *  secondaries clearly marked; links to relevant patterns + conditions. */
export default async function SystemHub({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSystem(slug)) notFound();
  const base = baseUrl();
  const s = systemSummary(slug);
  const paramRefs = parametersForSystem(slug);
  const primaries = paramRefs.filter((p) => p.primary);
  const secondaries = paramRefs.filter((p) => !p.primary);
  const patterns = patternsForSystem(slug);
  const conditions = conditionsForSystem(slug);
  const jsonLd = jsonLdString(
    // AUDIT bug #3 — system hubs carry a MedicalWebPage (about the group of tests),
    // matching parameter/pattern/condition pages for AEO/GEO consistency.
    medicalWebPage({
      name: `${s.name} — lab tests explained`,
      description: s.description,
      url: `${base}/systems/${slug}`,
      aboutName: `${s.name} tests`,
    }),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Body systems", url: `${base}/systems` },
      { name: s.name, url: `${base}/systems/${slug}` },
    ]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb" data-testid="system-breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/systems" className="hover:text-ink">Body systems</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">{s.name}</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="system-h1">
        {s.name}
      </h1>
      <p className="mt-4 max-w-[72ch] text-lg leading-relaxed text-ink">{s.description}</p>

      <section className="mt-8">
        <h2 className="mb-block font-serif text-xl font-semibold text-ink">Tests in this group</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="system-primaries">
          {primaries.map((p) => (
            <li key={p.slug}>
              <Link href={`/parameters/${p.slug}`} data-testid="system-param" className="block rounded-xl border border-hairline bg-surface p-3 hover:border-brand/40">
                {p.canonical}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {secondaries.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-block font-serif text-xl font-semibold text-ink">Also read in this context</h2>
          <p className="mb-block text-sm text-muted">
            These tests have their home in another group but are read alongside {s.name.toLowerCase()}.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="system-secondaries">
            {secondaries.map((p) => (
              <li key={p.slug}>
                <Link href={`/parameters/${p.slug}`} data-testid="system-secondary-param" className="block rounded-xl border border-hairline bg-surface p-3 hover:border-brand/40">
                  {p.canonical} <span className="text-xs text-muted">· cross-listed</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-x-6 sm:grid-cols-2">
      {patterns.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-block font-serif text-xl font-semibold text-ink">Related patterns</h2>
          <ul className="space-y-2" data-testid="system-patterns">
            {patterns.map((p) => (
              <li key={p.slug}>
                <Link href={`/patterns/${p.slug}`} className="text-brand hover:underline">{p.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {conditions.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-block font-serif text-xl font-semibold text-ink">Related conditions</h2>
          <ul className="space-y-2" data-testid="system-conditions">
            {conditions.map((c) => (
              <li key={c.slug}>
                <Link href={`/conditions/${c.slug}`} className="text-brand hover:underline">{c.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      </div>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
