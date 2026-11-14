import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { MCV_ARTICLE } from "@/content/blog/mcv";
import {
  article,
  faqPage,
  breadcrumbList,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/mcv-blood-test";

export function generateMetadata(): Metadata {
  const a = MCV_ARTICLE;
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `${a.title} | ${brand.name}`,
    description: a.metaDescription,
    keywords: [a.primaryKeyword, ...a.secondaryKeywords],
    alternates: { canonical: url },
    openGraph: {
      title: a.h1,
      description: a.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default function McvBlogPage() {
  const a = MCV_ARTICLE;
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    article({
      headline: a.h1,
      description: a.metaDescription,
      url,
      dateModified: a.lastReviewed,
      datePublished: a.publishDate,
    }),
    faqPage(a.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Blog", url: `${base}/blog` },
      { name: a.h1, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/blog" className="hover:text-ink">Blog</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {a.h1}
      </h1>

      <p className="mt-2 text-sm text-muted">
        Last reviewed: {a.lastReviewed}
      </p>

      <p className="mt-6 text-lg leading-relaxed text-ink" data-testid="blog-lede">
        {a.lede}
      </p>

      <div className="mt-4">
        <Link
          href="/parameters/mcv"
          className="text-sm text-brand hover:underline"
        >
          → See the full MCV reference page with normal ranges and doctor questions
        </Link>
      </div>

      <div className="prose prose-sm mt-10 max-w-none text-ink sm:prose">
        {a.sections.map((s) => (
          <section key={s.h2} className="mt-8">
            <h2 className="font-serif text-2xl font-semibold text-ink">{s.h2}</h2>
            {s.body.split("\n\n").map((para, i) => (
              <p key={i} className="mt-3 leading-relaxed text-muted">
                {para}
              </p>
            ))}
          </section>
        ))}
      </div>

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

      <div className="mt-10 rounded-xl border border-hairline bg-surface p-5">
        <p className="text-sm text-muted">
          Want to understand your own MCV result?{" "}
          <Link href="/upload" className="text-brand hover:underline">
            Upload your blood test report
          </Link>{" "}
          for a free plain-language explanation.
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
