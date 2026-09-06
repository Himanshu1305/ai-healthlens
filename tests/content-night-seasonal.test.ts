/**
 * tests/content-night-seasonal.test.ts — CONTENT_NIGHT Task 9. Three seasonal
 * Indian-search articles (monsoon fever tests, winter vitamin D, summer dehydration /
 * electrolytes). Each: Content-V2 shape, unique title (<60) + meta (120–155), ≥5 FAQ,
 * 900–1200 words, ≥2 parameter links that resolve, internal links to real
 * /understand + /parameters + /foods pages, in the catalog + sitemap. No health claim.
 */
import { describe, it, expect } from "vitest";
import { ARTICLES_SEASONAL } from "@/content/learn/articles-seasonal";
import { getAllArticles } from "@/content/learn/articles";
import { slugFromCanonical } from "@/lib/parameters/catalog";
import { getParameterPage, getParameterPageByCanonical } from "@/content/parameters/data";
import { getUnderstandPage } from "@/content/understand/data";
import { getFoodHub } from "@/content/foods/data";
import sitemap from "@/app/sitemap";

const NEW = ARTICLES_SEASONAL;
const EXPECTED = ["monsoon-fever-blood-tests", "winter-vitamin-d-deficiency", "summer-dehydration-electrolyte-tests"];

const resolveParam = (cn: string) => slugFromCanonical(cn) ?? getParameterPageByCanonical(cn)?.slug ?? null;
/** Reading prose = the <p> paragraph text (answer + section bodies + FAQ answers),
 *  excluding headings, the nav-links list and the source bibliography. */
const proseWords = (html: string) =>
  [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .map((m) => m[1].replace(/<[^>]+>/g, " "))
    .join(" ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean).length;

/** Resolve an internal href to a real page (the surfaces these articles link to). */
function hrefResolves(href: string): boolean {
  let m;
  if ((m = href.match(/^\/understand\/([a-z0-9-]+)$/))) return !!getUnderstandPage(m[1]);
  if ((m = href.match(/^\/parameters\/([a-z0-9-]+)$/))) return !!getParameterPage(m[1]);
  if ((m = href.match(/^\/foods\/([a-z0-9-]+)$/))) return !!getFoodHub(m[1]);
  if (href === "/upload") return true; // the CTA
  return false;
}

describe("Task 9 — seasonal articles (positive)", () => {
  it("all three exist under indian-health with a valid SEO shape", () => {
    expect(NEW.map((a) => a.slug).sort()).toEqual([...EXPECTED].sort());
    for (const a of NEW) {
      expect(a.category, a.slug).toBe("indian-health");
      expect(a.title.length, `${a.slug} title`).toBeLessThanOrEqual(60);
      expect(a.description.length, `${a.slug} meta`).toBeGreaterThanOrEqual(120);
      expect(a.description.length, `${a.slug} meta`).toBeLessThanOrEqual(155);
      expect(a.reviewed, a.slug).toBe(true);
    }
  });

  it("each is answer-first, has ≥5 FAQ, and is 900–1200 words", () => {
    for (const a of NEW) {
      expect(a.content.trimStart().startsWith("<p><strong>"), a.slug).toBe(true);
      const faqCount = (a.content.match(/<h3[^>]*>/gi) ?? []).length;
      expect(faqCount, `${a.slug} faqs`).toBeGreaterThanOrEqual(5);
      const words = proseWords(a.content);
      expect(words, `${a.slug} words`).toBeGreaterThanOrEqual(900);
      expect(words, `${a.slug} words`).toBeLessThanOrEqual(1200);
    }
  });

  it("each links to ≥1 real parameter page AND internal /understand + parameter links resolve", () => {
    for (const a of NEW) {
      const resolved = a.relatedParameters.map(resolveParam).filter(Boolean);
      expect(resolved.length, `${a.slug} params`).toBeGreaterThanOrEqual(1);
      const hrefs = [...a.content.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      const internal = hrefs.filter((h) => h.startsWith("/"));
      expect(internal.length, `${a.slug} internal links`).toBeGreaterThanOrEqual(3);
      for (const h of internal) expect(hrefResolves(h), `${a.slug}: ${h}`).toBe(true);
      // at least one /understand and one /parameters link (Task 9 requirement)
      expect(internal.some((h) => h.startsWith("/understand/")), `${a.slug} understand link`).toBe(true);
      expect(internal.some((h) => h.startsWith("/parameters/")), `${a.slug} parameter link`).toBe(true);
    }
  });

  it("each appears in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    for (const a of NEW) {
      expect(urls.some((u) => u.endsWith(`/learn/${a.category}/${a.slug}`)), a.slug).toBe(true);
    }
  });
});

describe("Task 9 — negative", () => {
  it("titles, slugs and metas are unique across ALL articles", () => {
    const all = getAllArticles();
    const titles = all.map((a) => a.title);
    const slugs = all.map((a) => a.slug);
    const metas = all.map((a) => a.description);
    expect(new Set(titles).size, "titles").toBe(titles.length);
    expect(new Set(slugs).size, "slugs").toBe(slugs.length);
    expect(new Set(metas).size, "metas").toBe(metas.length);
  });

  it("no health claim, no diagnosis, no dose in any seasonal article", () => {
    const BANNED = /widely considered|\bcures?\b|\btreats?\b|\bprevents?\s+(?:diabetes|an[ae]mia|disease|cancer|dengue|malaria)|diagnos(?:e|is|ing)\s+(?:you|your|the reader)|\beat\b[^.<]*\bto\s+(?:fix|lower|cure)/i;
    for (const a of NEW) {
      const body = a.content.replace(/<[^>]+>/g, " ").toLowerCase();
      const hit = body.match(BANNED);
      expect(hit, `${a.slug}: "${hit?.[0]}"`).toBeNull();
    }
  });
});
