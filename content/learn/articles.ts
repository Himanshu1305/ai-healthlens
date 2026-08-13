/**
 * content/learn/articles.ts — learn articles as TypeScript (Workers rule: no
 * MDX filesystem reads). Content is authored as trusted in-repo HTML strings so
 * it bundles into the deployment. Same pattern as the legal content module.
 *
 * The 5 launch articles are authored in Phase 5; this module also provides the
 * lookup helpers used by the sitemap, the learn pages, and interlinking.
 */
import { CATEGORIES, type CategorySlug } from "@/content/learn/categories";

export interface Article {
  slug: string;
  category: CategorySlug;
  title: string;
  description: string; // 120-155 chars for meta
  keywords: string[]; // primary keyword first
  reviewed: boolean; // false until founder reviews
  publishedAt: string; // ISO date
  relatedParameters: string[]; // canonical parameter names from the catalog
  content: string; // full article as an HTML string
}

export const ARTICLES: Article[] = [];

export function getAllArticles(): Article[] {
  return ARTICLES;
}

export function getArticleBySlug(
  category: string,
  slug: string,
): Article | null {
  return (
    ARTICLES.find((a) => a.category === category && a.slug === slug) ?? null
  );
}

export function getArticlesByCategory(category: string): Article[] {
  return ARTICLES.filter((a) => a.category === category);
}

export function categoryTitle(category: string): string {
  return category in CATEGORIES
    ? CATEGORIES[category as CategorySlug].title
    : category;
}
