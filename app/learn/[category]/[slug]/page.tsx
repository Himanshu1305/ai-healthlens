import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { getAllArticles, getArticleBySlug } from "@/content/learn/articles";
import { CATEGORIES } from "@/content/learn/categories";
import { shouldShowDraftBanner } from "@/lib/publish";
import { slugFromCanonical } from "@/lib/parameters/catalog";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { article as articleLd, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

/** Extract FAQ Q&A from an article's "Frequently asked questions" H3/P pairs. */
function extractArticleFaqs(html: string): Array<{ q: string; a: string }> {
  const faqStart = html.search(/<h2[^>]*>\s*Frequently asked questions/i);
  if (faqStart < 0) return [];
  const section = html.slice(faqStart).split(/<h2[^>]*>\s*Sources/i)[0];
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const out: Array<{ q: string; a: string }> = [];
  const re = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(section)) !== null) out.push({ q: strip(m[1]), a: strip(m[2]) });
  return out;
}

export function generateStaticParams() {
  return getAllArticles().map((a) => ({ category: a.category, slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const article = getArticleBySlug(category, slug);
  if (!article) return {};
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = `${base}/learn/${article.category}/${article.slug}`;
  return {
    title: `${article.title} | ${brand.name}`,
    description: article.description,
    keywords: article.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: article.title,
      description: article.description,
      url,
      images: [`${base}/og-default.png`],
      type: "article",
    },
  };
}

const CONTENT_CLASSES =
  "mt-8 text-ink [&_h2]:mt-8 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-ink [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-muted [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-muted [&_li]:mt-1 [&_strong]:font-semibold [&_strong]:text-ink [&_a]:text-brand [&_a]:underline [&_figure]:my-6 [&_svg]:h-auto [&_svg]:w-full [&_svg]:max-w-full [&_figcaption]:mt-2 [&_figcaption]:text-sm [&_figcaption]:text-muted [&_table]:my-4 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:text-sm [&_th]:p-2 [&_th]:text-left [&_th]:font-semibold [&_th]:text-ink [&_td]:border-t [&_td]:border-hairline [&_td]:p-2 [&_td]:align-top [&_td]:text-muted";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const article = getArticleBySlug(category, slug);
  if (!article) notFound();

  const t = await getTranslations("learn");
  const categoryTitle = CATEGORIES[article.category].title;
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;

  // Full Article schema with Organization author/publisher (name + URL + logo)
  // and genuine per-page dates (Phase 7). dateModified defaults to publishedAt
  // (the article has not been modified since) — never a build timestamp.
  // OVERNIGHT2 Task 1/12 — also emit FAQPage from the article's FAQ section so AI
  // engines and Google rich results can cite the Q&A. Extracted from the H3/P pairs
  // under the "Frequently asked questions" H2.
  const faqPairs = extractArticleFaqs(article.content);
  const jsonLd = jsonLdString(
    articleLd({
      headline: article.title,
      description: article.description,
      url: `${base}/learn/${article.category}/${article.slug}`,
      datePublished: article.publishedAt,
    }),
    ...(faqPairs.length >= 2 ? [faqPage(faqPairs)] : []),
    // SEO Sprint 1 (E.1) — breadcrumb trail on every learn article.
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Learn", url: `${base}/learn` },
      { name: categoryTitle, url: `${base}/learn/${article.category}` },
      { name: article.title, url: `${base}/learn/${article.category}/${article.slug}` },
    ]),
  );

  const relatedParams = article.relatedParameters
    .map((cn) => ({
      cn,
      slug: slugFromCanonical(cn) ?? getParameterPageByCanonical(cn)?.slug ?? null,
    }))
    .filter((p): p is { cn: string; slug: string } => p.slug !== null);

  return (
    <ReadingLayout
      className="py-10 sm:py-14"
      related={relatedParams.map((p) => ({ label: p.cn, href: `/parameters/${p.slug}` }))}
    >
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">
          {t("breadcrumbHome")}
        </Link>
        <span className="px-1.5">/</span>
        <Link href="/learn" className="hover:text-ink">
          {t("breadcrumbLearn")}
        </Link>
        <span className="px-1.5">/</span>
        <Link href={`/learn/${article.category}`} className="hover:text-ink">
          {categoryTitle}
        </Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {article.title}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {t("publishedOn", {
          date: new Date(article.publishedAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
        })}
      </p>

      {shouldShowDraftBanner(article.reviewed) && (
        <div
          data-testid="draft-banner"
          className="mt-4 flex items-start gap-2 rounded-md border border-status-warn/30 bg-status-warn/5 p-3 text-sm text-status-warn"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <strong className="font-medium">{t("draftTitle")}</strong> — {t("draftBody")}
          </span>
        </div>
      )}

      <div
        className={CONTENT_CLASSES}
        dangerouslySetInnerHTML={{ __html: article.content }}
      />

      {relatedParams.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("relatedParams")}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {relatedParams.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/parameters/${p.slug}`}
                  className="inline-flex rounded-full border border-hairline bg-surface px-3 py-1.5 text-sm text-ink hover:border-brand/50"
                >
                  {p.cn}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        data-testid="learn-cta"
        className="mt-10 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">{t("ctaTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("ctaBody")}</p>
        <Link
          href="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </article>
    </ReadingLayout>
  );
}
