import { ReportCheckCta } from "@/components/ReportCheckCta";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import type { BlogArticle } from "@/content/blog/mcv";
import {
  article as articleLd,
  faqPage,
  breadcrumbList,
  medicalWebPage,
  medicalTest,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

/** **bold** → <strong>. Nothing else is interpreted (content is trusted, in-repo). */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

type Run =
  | { kind: "p"; lines: string[] }
  | { kind: "ul"; lines: string[] }
  | { kind: "ol"; lines: string[] }
  | { kind: "table"; lines: string[] };

const OL_RE = /^\d+\.\s+/;
const TABLE_SEP_RE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

function lineKind(l: string): Run["kind"] {
  if (l.startsWith("- ")) return "ul";
  if (OL_RE.test(l)) return "ol";
  if (l.startsWith("|")) return "table";
  return "p";
}

function tableCells(row: string): string[] {
  return row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

/**
 * A block separated by a blank line. Consecutive lines are grouped into runs:
 * "- " bullets, "1. " numbered items, "|" table rows (first row = header,
 * "|---|" separator skipped), or paragraph text. Single-line HTML comments
 * (editorial notes such as infographic briefs) are not rendered.
 */
function Block({ block }: { block: string }) {
  const lines = block
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0 && !/^\s*<!--.*-->\s*$/.test(l));
  const runs: Run[] = [];
  for (const l of lines) {
    const kind = lineKind(l);
    const last = runs[runs.length - 1];
    if (last && last.kind === kind) last.lines.push(l);
    else runs.push({ kind, lines: [l] } as Run);
  }
  return (
    <>
      {runs.map((r, i) => {
        if (r.kind === "ul")
          return (
            <ul key={i} className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              {r.lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.slice(2)} />
                </li>
              ))}
            </ul>
          );
        if (r.kind === "ol")
          return (
            <ol key={i} className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed text-muted">
              {r.lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l.replace(OL_RE, "")} />
                </li>
              ))}
            </ol>
          );
        if (r.kind === "table") {
          const rows = r.lines.filter((l) => !TABLE_SEP_RE.test(l)).map(tableCells);
          const [head, ...body] = rows;
          return (
            <div key={i} className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-muted">
                {head && (
                  <thead>
                    <tr className="border-b border-hairline">
                      {head.map((c, j) => (
                        <th key={j} className="px-3 py-2 font-semibold text-ink">
                          <Inline text={c} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {body.map((row, j) => (
                    <tr key={j} className="border-b border-hairline">
                      {row.map((c, k) => (
                        <td key={k} className="px-3 py-2 align-top">
                          <Inline text={c} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <p key={i} className="mt-3 leading-relaxed text-muted">
            <Inline text={r.lines.join(" ")} />
          </p>
        );
      })}
    </>
  );
}

/**
 * The shared blog-article view (SEO Sprint 1). Renders the answer-first lede,
 * sections, FAQs, related-test links and the upload CTA, plus the page's JSON-LD:
 * Article by default, or MedicalWebPage + MedicalTest when the article declares
 * `medicalTest`. Every article gets BreadcrumbList + FAQPage.
 */
export function BlogArticleView({ article: a, path }: { article: BlogArticle; path: string }) {
  const base = baseUrl();
  const url = `${base}${path}`;

  const nodes: object[] = a.medicalTest
    ? [
        medicalWebPage({
          name: a.h1,
          description: a.metaDescription,
          url,
          aboutName: a.medicalTest.name,
          aboutType: "MedicalTest",
          lastReviewed: a.lastReviewed,
          datePublished: a.publishDate,
          dateModified: a.lastReviewed,
        }),
        medicalTest({
          name: a.medicalTest.name,
          alternateName: a.medicalTest.alternateName,
          relevantSpecialty: a.medicalTest.specialty,
        }),
      ]
    : [
        articleLd({
          headline: a.h1,
          description: a.metaDescription,
          url,
          dateModified: a.lastReviewed,
          datePublished: a.publishDate,
        }),
      ];
  const jsonLd = jsonLdString(
    ...nodes,
    faqPage(a.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Blog", url: `${base}/blog` },
      { name: a.h1, url },
    ]),
  );

  // The article's own test page first, then its related links, without repeats.
  const sidebarLinks = [...(a.parameter ? [a.parameter] : []), ...(a.relatedLinks ?? [])].filter(
    (l, i, all) => all.findIndex((x) => x.href === l.href) === i,
  );

  return (
    <ReadingLayout className="py-10 sm:py-14" related={sidebarLinks}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/blog" className="hover:text-ink">Blog</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {a.h1}
      </h1>

      <p className="mt-2 text-sm text-muted">Last reviewed: {a.lastReviewed}</p>

      <p className="mt-6 text-lg leading-relaxed text-ink" data-testid="blog-lede">
        {a.lede}
      </p>

      {a.parameter && (
        <div className="mt-4">
          <Link href={a.parameter.href} className="text-sm text-brand hover:underline">
            → {a.parameter.label}
          </Link>
        </div>
      )}

      <ReportCheckCta source="blog" />

      <div className="mt-10 max-w-none text-ink">
        {a.sections.map((s) => (
          <section key={s.h2} className="mt-8">
            <h2 className="font-serif text-2xl font-semibold text-ink">{s.h2}</h2>
            {s.body.split("\n\n").map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
      </div>

      {a.relatedLinks && a.relatedLinks.length > 0 && (
        <section className="mt-12" data-testid="blog-related">
          <h2 className="font-serif text-2xl font-semibold text-ink">Related tests and guides</h2>
          <ul className="mt-4 space-y-2 text-muted">
            {a.relatedLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="font-medium text-brand hover:underline">
                  {l.label}
                </Link>{" "}
                — {l.note}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {a.faqs.map(({ q, a: answer }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      {a.sources && a.sources.length > 0 && (
        <section className="mt-10" data-testid="blog-sources">
          <h2 className="font-serif text-xl font-semibold text-ink">Sources</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
            {a.sources.map((src) => (
              <li key={src}>{src}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 rounded-xl border border-hairline bg-surface p-5" data-testid="blog-cta">
        <p className="text-sm text-muted">
          Want to understand your own {a.primaryKeyword.replace(/ blood test$/i, "")} result?{" "}
          <Link href="/upload" className="text-brand hover:underline">
            Upload your blood test report
          </Link>{" "}
          for a free plain-language explanation, or see{" "}
          <Link href="/enter-results" className="text-brand hover:underline">
            how to enter your results
          </Link>
          .
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </ReadingLayout>
  );
}
