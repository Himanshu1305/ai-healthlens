import { describe, it, expect } from "vitest";
import {
  ARTICLES,
  getAllArticles,
  getArticleBySlug,
} from "@/content/learn/articles";
import { CATEGORIES } from "@/content/learn/categories";
import { slugFromCanonical } from "@/lib/parameters/catalog";
import sitemap from "@/app/sitemap";

const CITATION_RE = /\[[^\]]+,\s*\d{4}\]/;

describe("learn articles — data", () => {
  it("has the launch articles (duplicate how-to-read articles merged into the pillar), all with valid categories", () => {
    // 10 earlier articles + 5 OVERNIGHT Content V2 articles (creatinine, blood-test
    // prep, liver function tests, uric acid, vitamin B12) + 3 CONTENT_NIGHT seasonal
    // articles (monsoon fever, winter vitamin D, summer dehydration).
    expect(ARTICLES).toHaveLength(23); // 25 minus the two how-to-read articles merged into /learn/reading-your-report (Dec 2026)
    for (const a of ARTICLES) {
      expect(a.category in CATEGORIES).toBe(true);
    }
  });

  // Batch 2, Phase 2: all content is now founder-reviewed (the draft banner is
  // suppressed in production regardless via lib/publish.shouldShowDraftBanner).
  it("all articles are reviewed: true (founder review complete — Batch 2)", () => {
    expect(ARTICLES.every((a) => a.reviewed === true)).toBe(true);
  });

  it("every article has a unique slug and a unique meta description", () => {
    const slugs = ARTICLES.map((a) => `${a.category}/${a.slug}`);
    const descs = ARTICLES.map((a) => a.description);
    expect(new Set(slugs).size).toBe(ARTICLES.length);
    expect(new Set(descs).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) {
      expect(a.description.length).toBeGreaterThanOrEqual(100);
      expect(a.description.length).toBeLessThanOrEqual(160);
    }
  });
});

describe("learn articles — content quality", () => {
  for (const a of ARTICLES) {
    it(`${a.slug}: no hardcoded brand name`, () => {
      expect(a.content).not.toContain("AI HealthLens");
    });
    it(`${a.slug}: has a question-form H2`, () => {
      expect(/<h2>[^<]*\?<\/h2>/.test(a.content)).toBe(true);
    });
    it(`${a.slug}: has an FAQ block with at least 3 Q&As`, () => {
      expect(a.content).toContain("Frequently asked questions");
      const h3Count = (a.content.match(/<h3>/g) ?? []).length;
      expect(h3Count).toBeGreaterThanOrEqual(3);
    });
    it(`${a.slug}: has at least one inline citation`, () => {
      expect(CITATION_RE.test(a.content)).toBe(true);
    });
  }
});

describe("learn helpers", () => {
  it("getArticleBySlug returns the article for a valid path", () => {
    const a = getArticleBySlug("understanding-results", "what-does-ldl-cholesterol-mean");
    expect(a?.title).toContain("LDL");
  });
  it("getArticleBySlug returns null for an unknown path", () => {
    expect(getArticleBySlug("nope", "nope")).toBeNull();
  });
  it("related parameters resolve to parameter-page slugs", () => {
    expect(slugFromCanonical("LDL Cholesterol")).toBe("ldl-cholesterol");
    expect(slugFromCanonical("Vitamin D (25-OH)")).toBe("vitamin-d-25-oh");
  });
});

describe("sitemap includes all 5 articles", () => {
  const urls = sitemap().map((e) => e.url);
  for (const a of getAllArticles()) {
    it(`sitemap has /learn/${a.category}/${a.slug}`, () => {
      expect(urls.some((u) => u.endsWith(`/learn/${a.category}/${a.slug}`))).toBe(true);
    });
  }
});
