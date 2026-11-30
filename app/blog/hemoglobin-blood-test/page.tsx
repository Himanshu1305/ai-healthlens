import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BlogArticleView } from "@/app/blog/_components/BlogArticleView";
import { HEMOGLOBIN_ARTICLE } from "@/content/blog/hemoglobin";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/hemoglobin-blood-test";

export function generateMetadata(): Metadata {
  const a = HEMOGLOBIN_ARTICLE;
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

export default function HemoglobinBlogPage() {
  return <BlogArticleView article={HEMOGLOBIN_ARTICLE} path={PATH} />;
}
