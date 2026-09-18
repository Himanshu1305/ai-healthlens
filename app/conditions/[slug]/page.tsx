import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import { RelatedContent } from "@/components/RelatedContent";
import { isPublished } from "@/lib/publish";
import {
  publishedConditionPages,
  getConditionPage,
  conditionH1,
  conditionTitle,
  conditionMeta,
  conditionAnswer,
} from "@/content/conditions/data";
import { getPatternPage, patternH1 } from "@/content/patterns/data";
import { medicalWebPage, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return publishedConditionPages().map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getConditionPage(slug);
  if (!p) return {};
  const url = `${baseUrl()}/conditions/${p.slug}`;
  const title = conditionTitle(p);
  const description = conditionMeta(p);
  return {
    title: `${title} | ${brand.name}`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [`${baseUrl()}/og-default.png`] },
  };
}

export default async function ConditionPageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getConditionPage(slug);
  if (!p || !isPublished(p)) notFound();

  const base = baseUrl();
  const url = `${base}/conditions/${p.slug}`;
  const h1 = conditionH1(p);
  const meta = conditionMeta(p);

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: conditionTitle(p),
      description: meta,
      url,
      aboutName: p.label,
      aboutType: "MedicalCondition",
      lastReviewed: p.lastReviewed,
      dateModified: p.lastReviewed,
      // NIGHT6 Task 7 — speakable: the answer block + the characterised-by line.
      speakableSelectors: ["[data-testid='condition-answer']", "[data-testid='condition-characterised']"],
    }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Conditions", url: `${base}/conditions` },
      { name: conditionTitle(p), url },
    ]),
  );

  const testLinks = p.tests.map((t) => ({ label: t.label, href: `/parameters/${t.paramSlug}` }));
  const patternLinks = p.relatedPatternSlugs
    .map((s) => getPatternPage(s))
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .map((x) => ({ label: patternH1(x), href: `/patterns/${x.slug}` }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/conditions" className="hover:text-ink">Conditions</Link>
      </nav>

      <h1
        className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="condition-h1"
      >
        {h1}
      </h1>

      <p
        data-testid="condition-answer"
        className="mt-4 rounded-xl border border-hairline bg-surface p-4 leading-relaxed text-ink/90"
      >
        {conditionAnswer(p)}
      </p>

      {/* NIGHT6 Task 7 — a general description of the condition (never the reader). */}
      {p.characterisedBy && (
        <section className="mt-8" data-testid="condition-characterised">
          <h2 className="font-serif text-xl font-semibold text-ink">About this condition</h2>
          <p className="mt-2 leading-relaxed text-ink/90">This condition is characterised by {p.characterisedBy}.</p>
        </section>
      )}

      <section className="mt-8" data-testid="condition-tests">
        <h2 className="font-serif text-xl font-semibold text-ink">Tests commonly ordered</h2>
        <ul className="mt-3 space-y-2">
          {testLinks.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                data-testid="condition-test-link"
                className="font-medium text-brand underline underline-offset-4"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" data-testid="condition-cannot-determine">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What these tests cannot determine alone
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.cannotDetermine}</p>
      </section>

      {patternLinks.length > 0 && (
        <section className="mt-8" data-testid="condition-patterns">
          <h2 className="font-serif text-xl font-semibold text-ink">How these tests relate</h2>
          <p className="mt-2 leading-relaxed text-muted">
            When several of these values move together, doctors read them as a pattern:
          </p>
          <ul className="mt-3 space-y-2">
            {patternLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  data-testid="condition-pattern-link"
                  className="font-medium text-brand underline underline-offset-4"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8">
        <Disclosure title="Frequently asked questions" testId="condition-faq">
          <dl className="space-y-4 pt-2">
            {p.faqs.map((f) => (
              <div key={f.q}>
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      <RelatedContent
        groups={[
          {
            title: "Already have your results?",
            links: [{ label: `Understanding your ${p.label} test results`, href: `/understand/${p.understandSlug}` }],
          },
          { title: "Reference guides for each test", links: testLinks },
        ]}
      />

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
