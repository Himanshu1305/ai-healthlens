import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { BlogArticleView } from "@/app/blog/_components/BlogArticleView";
import { PUS_CELLS_ARTICLE } from "@/content/blog/pus-cells-in-urine";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/pus-cells-in-urine";

export function generateMetadata(): Metadata {
  const a = PUS_CELLS_ARTICLE;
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

export default function PusCellsBlogPage() {
  return <BlogArticleView article={PUS_CELLS_ARTICLE} path={PATH} />;
}
