import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BlogArticleView } from "@/app/blog/_components/BlogArticleView";
import { MICROALBUMIN_ARTICLE } from "@/content/blog/microalbumin";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/microalbumin-urine-test";

export function generateMetadata(): Metadata {
  const a = MICROALBUMIN_ARTICLE;
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `${a.title} | ${brand.name}`,
    description: a.metaDescription,
    keywords: [a.primaryKeyword, ...a.secondaryKeywords],
    alternates: { canonical: url },
    openGraph: {
      title: a.title,
      description: a.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
    twitter: {
      title: a.title,
      description: a.metaDescription,
    },
  };
}

export default function MicroalbuminBlogPage() {
  return <BlogArticleView article={MICROALBUMIN_ARTICLE} path={PATH} />;
}
