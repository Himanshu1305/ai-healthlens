import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BlogArticleView } from "@/app/blog/_components/BlogArticleView";
import { CRP_ARTICLE } from "@/content/blog/crp";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/crp-blood-test";

export function generateMetadata(): Metadata {
  const a = CRP_ARTICLE;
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

export default function CrpBlogPage() {
  return <BlogArticleView article={CRP_ARTICLE} path={PATH} />;
}
