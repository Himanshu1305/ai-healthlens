import { ReportCheckCta } from "@/components/ReportCheckCta";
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
import { FoodSummaryCard } from "@/components/FoodSummaryCard";
import { foodSummaryForHub } from "@/content/foods/data";
import { getHindiPatternPage } from "@/content/hi/patterns";
import { HeartPulse } from "lucide-react";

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
  // Session 4 Task 7 — reciprocal hreflang to the Hindi pattern page when one exists.
  const hasHindi = getHindiPatternPage(p.slug) != null;
  const languages = hasHindi
    ? { en: url, hi: `${baseUrl()}/hi/patterns/${p.slug}`, "x-default": url }
    : undefined;
  return {
    title: `${title} | ${brand.name}`,
    description,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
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
      // NIGHT6 Task 6 — speakable: the comfort note + the answer block (same
      // pattern as /es and /pt pattern pages and /parameters).
      speakableSelectors: ["[data-testid='pattern-comfort-note']", "[data-testid='pattern-answer']"],
    }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Patterns", url: `${base}/patterns` },
      { name: patternTitle(p), url },
    ]),
  );

  const food = p.foodHubSlug ? foodSummaryForHub(p.foodHubSlug) : null;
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

      {/* 1. Comfort note — the emotional landing. First, prominent, calm; a soft
          brand tint, never a warning colour. */}
      <p
        data-testid="pattern-comfort-note"
        className="mt-4 rounded-xl border border-brand/20 bg-brand/5 p-4 text-lg leading-relaxed text-ink sm:p-5"
      >
        {p.comfortNote}
      </p>

      {/* 2. What this combination means — the cited answer + why read together. */}
      <section className="mt-8" data-testid="pattern-meaning">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What this combination means
        </h2>
        <p className="mt-2 leading-relaxed text-ink/90" data-testid="pattern-answer">
          {patternAnswer(p)}
        </p>
        <p className="mt-2 leading-relaxed text-muted">
          Doctors read these together because {p.whyTogether} [{p.source.body}].
        </p>
      </section>

      {/* 3. Common reasons — benign causes first, each cited. Never "diagnoses". */}
      <ReportCheckCta source="pattern" />

      <section className="mt-8" data-testid="pattern-common-causes">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Common reasons doctors see this pattern
        </h2>
        <ul className="mt-3 space-y-2 text-muted">
          {p.commonCauses.map((c, i) => (
            <li key={i} data-testid="pattern-common-cause">
              {c.cause} [{c.source.body}]
            </li>
          ))}
        </ul>
      </section>

      {/* 4. What doctors look at — the named tests + next tests. */}
      <section className="mt-8" data-testid="pattern-look-at">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What doctors look at
        </h2>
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
        <p className="mt-3 leading-relaxed text-muted" data-testid="pattern-next-tests">
          {p.nextTests.charAt(0).toUpperCase() + p.nextTests.slice(1)} are the usual next steps when
          this pattern appears, to understand the cause [{p.nextTestsSource.body}].
        </p>
      </section>

      {/* 5. Food hub card — only when the pattern names a relevant hub. */}
      {food && (
        <div className="mt-8">
          <FoodSummaryCard hub={food.hub} rows={food.rows} note={food.note} />
        </div>
      )}

      {/* 6. Lifestyle note — only when set. Cited inline; movement icon. */}
      {p.lifestyleNote && (
        <section className="mt-8" data-testid="pattern-lifestyle">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
            <HeartPulse className="size-5 text-brand" aria-hidden />
            Lifestyle factors worth knowing
          </h2>
          <p className="mt-2 leading-relaxed text-muted">
            {p.lifestyleNote}
            {p.lifestyleSource ? ` [${p.lifestyleSource.body}]` : ""}
          </p>
        </section>
      )}

      {/* 7. What this cannot determine — after food/lifestyle so it does not lead
          with limitation. Important for trust. */}
      <section className="mt-8" data-testid="pattern-cannot-determine">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What this pattern cannot determine
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.cannotDetermine}</p>
      </section>

      {/* 8. FAQs — patient-perspective. */}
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
