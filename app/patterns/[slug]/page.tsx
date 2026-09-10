import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import { RelatedContent } from "@/components/RelatedContent";
import { isPublished } from "@/lib/publish";
import {
  publishedPatternPages,
  getPatternPage,
  patternH1,
  patternTitle,
  patternMeta,
  patternAnswer,
} from "@/content/patterns/data";
import { PANELS } from "@/content/parameters/types";
import { medicalWebPage, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return publishedPatternPages().map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const CONDITION_LABEL: Record<string, string> = {
  anaemia: "Blood tests for anaemia",
  "thyroid-disorders": "Blood tests for thyroid disorders",
  diabetes: "Blood tests for diabetes",
  "fatty-liver": "Blood tests for fatty liver",
  "kidney-disease": "Blood tests for kidney disease",
  "heart-health": "Blood tests for heart health",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getPatternPage(slug);
  if (!p) return {};
  const url = `${baseUrl()}/patterns/${p.slug}`;
  const title = patternTitle(p);
  const description = patternMeta(p);
  return {
    title: `${title} | ${brand.name}`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [`${baseUrl()}/og-default.png`] },
  };
}

export default async function PatternPageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getPatternPage(slug);
  if (!p || !isPublished(p)) notFound();

  const base = baseUrl();
  const url = `${base}/patterns/${p.slug}`;
  const h1 = patternH1(p);
  const meta = patternMeta(p);
  const panel = PANELS.find((x) => x.slug === p.relatedPanelSlug);

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: patternTitle(p),
      description: meta,
      url,
      aboutName: p.patternName,
      lastReviewed: p.lastReviewed,
      dateModified: p.lastReviewed,
    }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Patterns", url: `${base}/patterns` },
      { name: patternTitle(p), url },
    ]),
  );

  const paramLinks = p.params.map((x) => ({ label: x.label, href: `/parameters/${x.paramSlug}` }));
  const relatedLinks = [
    ...(panel ? [{ label: `${panel.name} panel`, href: `/parameters/panels/${panel.slug}` }] : []),
    ...(p.relatedConditionSlug
      ? [
          {
            label: CONDITION_LABEL[p.relatedConditionSlug] ?? `Blood tests — ${p.relatedConditionSlug}`,
            href: `/conditions/${p.relatedConditionSlug}`,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/patterns" className="hover:text-ink">Patterns</Link>
      </nav>

      <h1
        className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="pattern-h1"
      >
        {h1}
      </h1>

      {/* Answer block — what the combination is + why read together, cited. */}
      <p
        data-testid="pattern-answer"
        className="mt-4 rounded-xl border border-hairline bg-surface p-4 leading-relaxed text-ink/90"
      >
        {patternAnswer(p)}
      </p>

      {/* What doctors look at — the named tests, each linked to its page. */}
      <section className="mt-8" data-testid="pattern-look-at">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What does a doctor look at together?
        </h2>
        <p className="mt-2 leading-relaxed text-muted">
          Doctors read these together because {p.whyTogether} [{p.source.body}].
        </p>
        <ul className="mt-3 space-y-2">
          {paramLinks.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                data-testid="pattern-param-link"
                className="font-medium text-brand underline underline-offset-4"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* What this pattern cannot determine — explicit, never a diagnosis. */}
      <section className="mt-8" data-testid="pattern-cannot-determine">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What this pattern cannot determine
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.cannotDetermine}</p>
      </section>

      {/* Next tests a doctor may consider. */}
      <section className="mt-6" data-testid="pattern-next-tests">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Next tests a doctor may consider
        </h2>
        <p className="mt-2 leading-relaxed text-muted">
          {p.nextTests.charAt(0).toUpperCase() + p.nextTests.slice(1)} are the usual next steps when
          this pattern appears, to understand the cause [{p.nextTestsSource.body}].
        </p>
      </section>

      <div className="mt-8">
        <Disclosure title="Frequently asked questions" testId="pattern-faq">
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
          { title: "Reference guides for each test", links: paramLinks },
          ...(relatedLinks.length ? [{ title: "Related pages", links: relatedLinks }] : []),
        ]}
      />

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
