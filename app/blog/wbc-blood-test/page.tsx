import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BlogArticleView } from "@/app/blog/_components/BlogArticleView";
import { WBC_ARTICLE } from "@/content/blog/wbc";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/wbc-blood-test";

export function generateMetadata(): Metadata {
  const a = WBC_ARTICLE;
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

export default function WbcBlogPage() {
  return <BlogArticleView article={WBC_ARTICLE} path={PATH} />;
}
