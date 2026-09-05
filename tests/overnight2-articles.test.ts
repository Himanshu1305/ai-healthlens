/**
 * tests/overnight2-articles.test.ts — OVERNIGHT2 Task 1: the five gap-filling
 * articles. Each must have a unique title (<60) + meta (120–155), ≥5 FAQ, ≥2
 * parameter links that resolve to real pages, and appear in the catalog + sitemap.
 */
import { describe, it, expect } from "vitest";
import { ARTICLES_OVERNIGHT2 } from "@/content/learn/articles-overnight2";
import { getAllArticles } from "@/content/learn/articles";
import { slugFromCanonical } from "@/lib/parameters/catalog";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import sitemap from "@/app/sitemap";

const NEW = ARTICLES_OVERNIGHT2;

/** Same resolver the article route uses: catalog first, then the fuller page map. */
const resolveParam = (cn: string) =>
  slugFromCanonical(cn) ?? getParameterPageByCanonical(cn)?.slug ?? null;

describe("OVERNIGHT2 Task 1 — positive", () => {
  it("all five new articles exist with valid SEO shape", () => {
    expect(NEW.length).toBe(5);
    for (const a of NEW) {
      expect(a.title.length, a.slug).toBeLessThanOrEqual(60);
      expect(a.description.length, a.slug).toBeGreaterThanOrEqual(120);
      expect(a.description.length, a.slug).toBeLessThanOrEqual(155);
      expect(a.reviewed).toBe(true);
    }
  });

  it("each article has ≥5 FAQ pairs and answer-first opening", () => {
    for (const a of NEW) {
      const faqCount = (a.content.match(/<h3[^>]*>/gi) ?? []).length;
      expect(faqCount, a.slug).toBeGreaterThanOrEqual(5);
      expect(a.content.trimStart().startsWith("<p><strong>"), a.slug).toBe(true);
    }
  });

  it("each article links to ≥2 real parameter pages", () => {
    for (const a of NEW) {
      const resolved = a.relatedParameters.map(resolveParam).filter(Boolean);
      expect(resolved.length, a.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it("each new article appears in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    for (const a of NEW) {
      expect(urls.some((u) => u.endsWith(`/learn/${a.category}/${a.slug}`)), a.slug).toBe(true);
    }
  });
});

describe("OVERNIGHT2 Task 1 — negative", () => {
  it("titles, slugs and meta descriptions are unique across ALL articles", () => {
    const all = getAllArticles();
    const titles = all.map((a) => a.title);
    const slugs = all.map((a) => a.slug);
    const metas = all.map((a) => a.description);
    expect(new Set(titles).size, "titles").toBe(titles.length);
    expect(new Set(slugs).size, "slugs").toBe(slugs.length);
    expect(new Set(metas).size, "metas").toBe(metas.length);
  });

  it("no article uses a banned phrase or health claim", () => {
    const BANNED = /widely considered|\bcures?\b|\btreats?\b|\bprevents?\s+(?:diabetes|an[ae]mia|disease)|diagnos(?:e|is|ing)/i;
    for (const a of NEW) {
      const body = a.content.replace(/<[^>]+>/g, " ");
      expect(BANNED.test(body), `${a.slug}: ${body.match(BANNED)?.[0]}`).toBe(false);
    }
  });
});
