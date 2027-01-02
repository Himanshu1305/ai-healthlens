import { ReportCheckCta } from "@/components/ReportCheckCta";
import { understandTitle } from "@/lib/seo/ctr-titles";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import { RelatedContent } from "@/components/RelatedContent";
import { isPublished } from "@/lib/publish";
import {
  publishedUnderstandPages,
  getUnderstandPage,
  derivedFactsFor,
  landingFaqs,
  landingSectionHeadings,
  conditionMembers,
  hubLink,
  type UnderstandLanding,
  type UnderstandCondition,
  type UnderstandComparison,
} from "@/content/understand/data";
import { getParameterPage } from "@/content/parameters/data";
import { article as articleLd, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return publishedUnderstandPages().map((p) => ({ slug: p.slug }));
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
  const p = getUnderstandPage(slug);
  if (!p) return {};
  const url = `${baseUrl()}/understand/${p.slug}`;
  return {
    title: `${understandTitle(p.title)} | ${brand.name}`,
    description: p.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      title: understandTitle(p.title),
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

function CtaAndDisclaimer() {
  return (
    <>
      <section
        data-testid="understand-cta"
        className="mt-10 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">
          Understand your own report
        </h2>
        <p className="mt-1 text-sm text-muted">
          Upload your lab report and {brand.name} explains every value in plain
          words — with reference ranges and questions to ask your doctor.
        </p>
        <Link
          href="/upload"
          data-testid="understand-upload-cta"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your report
        </Link>
      </section>
      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </>
  );
}

function LandingView({ page }: { page: UnderstandLanding }) {
  const base = baseUrl();
  const url = `${base}/understand/${page.slug}`;
  const facts = derivedFactsFor(page);
  if (!facts) notFound();
  const faqs = landingFaqs(page);
  const headings = landingSectionHeadings(page);
  const hub = page.foodHubSlug ? hubLink(page.foodHubSlug) : null;

  // Sibling landing pages for internal linking (same cluster is not tracked, so
  // link a few other published landings — keeps every page ≥3 internal links).
  const siblings = publishedUnderstandPages()
    .filter((p): p is UnderstandLanding => p.kind === "landing" && p.slug !== page.slug)
    .slice(0, 5)
    .map((p) => ({ label: p.h1.replace(/^Understanding your /, ""), href: `/understand/${p.slug}` }));

  const jsonLd = jsonLdString(
    articleLd({ headline: page.h1, description: page.metaDescription, url, datePublished: page.lastReviewed }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Understand results", url: `${base}/understand` },
      { name: facts.canonical, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/understand" className="hover:text-ink">Understand results</Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="understand-h1">
        {page.h1}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="understand-intro">
        {page.intro}
      </p>

      {/* The normal range — derived from the parameter data, labs-vary caveat. */}
      <section className="mt-8 rounded-xl border border-hairline bg-surface p-5" data-testid="understand-range">
        <h2 className="font-serif text-xl font-semibold text-ink">
          What is the normal {facts.canonical} range?
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-hairline p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">India</dt>
            <dd className="mt-1 text-ink tabular-nums" data-testid="understand-range-india">{facts.rangeIndia}</dd>
          </div>
          <div className="rounded-lg border border-hairline p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">International</dt>
            <dd className="mt-1 text-ink tabular-nums">{facts.rangeGlobal}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-status-warn">{facts.rangeNote}</p>
        <p className="mt-2 text-xs text-muted">Source: {facts.citation}</p>
        {facts.rangeContext && (
          <p className="mt-3 border-l-2 border-brand/30 pl-3 text-sm leading-relaxed text-muted" data-testid="understand-range-context">
            {facts.rangeContext}
          </p>
        )}
      </section>

      <ReportCheckCta source="understand" />

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{headings[0]}</h2>
        <p className="mt-2 leading-relaxed text-muted">{facts.highMeans}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{headings[1]}</h2>
        <p className="mt-2 leading-relaxed text-muted">{facts.lowMeans}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{headings[2]}</h2>
        <p className="mt-2 leading-relaxed text-muted">{page.affects}</p>
        {facts.factors.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
            {facts.factors.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
      </section>

      {hub && (
        <section className="mt-6" data-testid="understand-food-hub">
          <p className="text-sm">
            <Link href={hub.href} className="font-medium text-brand underline underline-offset-4">
              See {hub.label} →
            </Link>
          </p>
        </section>
      )}

      <div className="mt-8">
        <Disclosure title="Frequently asked questions" testId="understand-faq">
          <dl className="space-y-4 pt-2">
            {faqs.map((f) => (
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
            title: "Full reference guide",
            links: [{ label: `${facts.canonical} reference ranges`, href: `/parameters/${facts.paramSlug}` }],
          },
          { title: "Other test results explained", links: siblings },
        ]}
      />

      <CtaAndDisclaimer />
    </div>
  );
}

function ConditionView({ page }: { page: UnderstandCondition }) {
  const base = baseUrl();
  const url = `${base}/understand/${page.slug}`;
  const members = conditionMembers(page);
  const memberLinks = members.map((m) => ({
    label: getParameterPage(m.paramSlug)?.canonical ?? m.slug,
    href: `/understand/${m.slug}`,
  }));
  const extraLinks = (page.extraParamLinks ?? []).map((l) => ({
    label: l.label,
    href: `/parameters/${l.paramSlug}`,
  }));
  const hubLinks = page.foodHubSlugs
    .map((s) => hubLink(s))
    .filter((h): h is { label: string; href: string } => !!h);

  const jsonLd = jsonLdString(
    articleLd({ headline: page.h1, description: page.metaDescription, url, datePublished: page.lastReviewed }),
    faqPage(page.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Understand results", url: `${base}/understand` },
      { name: page.h1, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/understand" className="hover:text-ink">Understand results</Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="understand-h1">
        {page.h1}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="understand-intro">
        {page.intro}
      </p>

      <section className="mt-8" data-testid="understand-group">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Which tests are included, and what does each result mean?
        </h2>
        <ul className="mt-3 space-y-2">
          {[...memberLinks, ...extraLinks].map((l) => (
            <li key={l.href}>
              <Link href={l.href} data-testid="understand-member" className="font-medium text-brand underline underline-offset-4">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {(hubLinks.length > 0 || (page.externalLinks?.length ?? 0) > 0) && (
        <section className="mt-6" data-testid="understand-hubs">
          <h2 className="font-serif text-xl font-semibold text-ink">Related food and reference pages</h2>
          <ul className="mt-3 space-y-2">
            {hubLinks.map((h) => (
              <li key={h.href}>
                <Link href={h.href} data-testid="understand-food-hub" className="font-medium text-brand underline underline-offset-4">
                  {h.label}
                </Link>
              </li>
            ))}
            {(page.externalLinks ?? []).map((l) => (
              <li key={l.href}>
                <Link href={l.href} data-testid="understand-external" className="font-medium text-brand underline underline-offset-4">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8">
        <Disclosure title="Frequently asked questions" testId="understand-faq">
          <dl className="space-y-4 pt-2">
            {page.faqs.map((f) => (
              <div key={f.q}>
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      <CtaAndDisclaimer />
    </div>
  );
}

function ComparisonView({ page }: { page: UnderstandComparison }) {
  const base = baseUrl();
  const url = `${base}/understand/${page.slug}`;
  const jsonLd = jsonLdString(
    articleLd({ headline: page.h1, description: page.metaDescription, url, datePublished: page.lastReviewed }),
    faqPage(page.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Understand results", url: `${base}/understand` },
      { name: page.h1, url },
    ]),
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/understand" className="hover:text-ink">Understand results</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="understand-h1">
        {page.h1}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="understand-intro">{page.intro}</p>

      {/* The comparison table scrolls INSIDE its container at 390px — the page never
          scrolls horizontally. */}
      <section className="mt-8 overflow-x-auto" data-testid="comparison-table">
        <table className="w-full min-w-[20rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-hairline text-left">
              <th scope="col" className="py-2 pr-3 font-medium text-ink"> </th>
              <th scope="col" className="py-2 pr-3 font-medium text-ink">{page.paramA.label}</th>
              <th scope="col" className="py-2 font-medium text-ink">{page.paramB.label}</th>
            </tr>
          </thead>
          <tbody>
            {page.rows.map((r) => (
              <tr key={r.aspect} className="border-b border-hairline/60 align-top">
                <th scope="row" className="py-2 pr-3 font-normal text-ink">{r.aspect}</th>
                <td className="py-2 pr-3 text-muted">{r.a}</td>
                <td className="py-2 text-muted">{r.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">Why a doctor may order both</h2>
        <p className="mt-2 leading-relaxed text-muted">{page.whyBoth}</p>
      </section>

      <div className="mt-8">
        <Disclosure title="Frequently asked questions" testId="understand-faq">
          <dl className="space-y-4 pt-2">
            {page.faqs.map((f) => (
              <div key={f.q}>
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      <RelatedContent
        groups={[{
          title: "Full reference guides",
          links: [
            { label: `${page.paramA.label} reference ranges`, href: `/parameters/${page.paramA.paramSlug}` },
            { label: `${page.paramB.label} reference ranges`, href: `/parameters/${page.paramB.paramSlug}` },
          ],
        }]}
      />
      <CtaAndDisclaimer />
    </div>
  );
}

export default async function UnderstandPageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getUnderstandPage(slug);
  if (!p || !isPublished(p)) notFound();
  if (p.kind === "landing") return <LandingView page={p} />;
  if (p.kind === "comparison") return <ComparisonView page={p} />;
  return <ConditionView page={p} />;
}
