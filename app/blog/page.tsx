import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MCV_ARTICLE } from "@/content/blog/mcv";
import { MCH_ARTICLE } from "@/content/blog/mch";
import { TSH_ARTICLE } from "@/content/blog/tsh";
import { HEMOGLOBIN_ARTICLE } from "@/content/blog/hemoglobin";
import { WBC_ARTICLE } from "@/content/blog/wbc";
import { PLATELETS_ARTICLE } from "@/content/blog/platelets";
import { CREATININE_ARTICLE } from "@/content/blog/creatinine";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const ARTICLES = [MCV_ARTICLE, MCH_ARTICLE, TSH_ARTICLE, HEMOGLOBIN_ARTICLE, WBC_ARTICLE, PLATELETS_ARTICLE, CREATININE_ARTICLE];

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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Blood Test Guides
      </h1>
      <p className="mt-2 text-lg text-muted">
        Plain-language explanations of common blood test results.
      </p>

      <ul className="mt-10 space-y-6">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link
              href={`/blog/${a.slug}`}
              className="block rounded-xl border border-hairline bg-surface p-5 hover:border-brand/50"
            >
              <span className="font-serif text-lg font-semibold text-ink">{a.title}</span>
              <span className="mt-1 block text-sm text-muted">{a.lede}</span>
              <span className="mt-3 block text-xs text-muted">
                Last reviewed: {a.lastReviewed}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
