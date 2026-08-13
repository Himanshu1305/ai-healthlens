/**
 * lib/results/article-links.ts — results → article interlinking.
 *
 * Given a parameter and its flag direction, returns up to 2 relevant articles.
 * Never returns links for `normal` flags (keeps a calm, all-clear page calm).
 * Links carry ZERO user or report identifiers — just the article URL parts.
 */
import type { Flag } from "@/lib/types";
import { getAllArticles } from "@/content/learn/articles";

export interface ArticleLink {
  slug: string;
  category: string;
  title: string;
  relatedParameters: string[];
}

type Direction = "low" | "high" | "general";

function flagDirection(flag: Flag): Direction {
  if (flag === "low" || flag === "borderline_low" || flag === "critical_low") return "low";
  if (flag === "high" || flag === "borderline_high" || flag === "critical_high") return "high";
  return "general";
}

export function getArticlesForParameter(
  canonicalName: string,
  flag: Flag,
): ArticleLink[] {
  // No links when the value is fine.
  if (flag === "normal") return [];

  const direction = flagDirection(flag);
  const matches = getAllArticles().filter((a) =>
    a.relatedParameters.includes(canonicalName),
  );

  // Prefer articles whose text reflects the flag direction (e.g. a "low
  // Vitamin D" article when the flag is low), then fall back to the rest.
  const scored = matches
    .map((a) => {
      const hay = `${a.title} ${a.slug} ${a.keywords.join(" ")}`.toLowerCase();
      const directional =
        direction !== "general" && hay.includes(direction) ? 1 : 0;
      return { a, directional };
    })
    .sort((x, y) => y.directional - x.directional);

  return scored.slice(0, 2).map(({ a }) => ({
    slug: a.slug,
    category: a.category,
    title: a.title,
    relatedParameters: [...a.relatedParameters],
  }));
}
