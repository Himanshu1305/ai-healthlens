import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { BLOG_ARTICLES } from "@/content/blog";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const ARTICLES = BLOG_ARTICLES;

export function generateMetadata(): Metadata {
  const base = baseUrl();
  return {
    title: `Blood Test Guides | ${brand.name}`,
    description:
      "Plain-language guides to common blood tests — what each result means, normal ranges, and when to see a doctor.",
    alternates: { canonical: `${base}/blog` },
    openGraph: {
      title: `Blood Test Guides | ${brand.name}`,
      description:
        "Plain-language guides to common blood tests — what each result means, normal ranges, and when to see a doctor.",
      url: `${base}/blog`,
      images: [`${base}/og-default.png`],
    },
    twitter: {
      title: `Blood Test Guides | ${brand.name}`,
      description:
        "Plain-language guides to common blood tests — what each result means, normal ranges, and when to see a doctor.",
    },
  };
}

export default function BlogIndexPage() {
  const base = baseUrl();

  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Blog", url: `${base}/blog` },
    ]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Blood Test Guides
      </h1>
      <p className="mt-2 text-lg text-muted">
        Plain-language explanations of common blood test results.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link
              href={`/blog/${a.slug}`}
              className="flex h-full flex-col rounded-xl border border-hairline bg-surface p-5 hover:border-brand/50"
            >
              <span className="font-serif text-lg font-semibold text-ink">{a.title}</span>
              <span className="mt-1 block text-sm text-muted">{a.lede}</span>
              <span className="mt-auto block pt-3 text-xs text-muted">
                Last reviewed: {a.lastReviewed}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
