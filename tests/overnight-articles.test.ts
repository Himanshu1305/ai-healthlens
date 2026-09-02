/**
 * tests/overnight-articles.test.ts — OVERNIGHT Phase 10: the five new Content V2
 * articles. Each is answer-first, cited, 800–1500 words, has ≥4 FAQ pairs, links
 * to real parameter pages, and carries no diagnosis language, medication name or
 * uncited statistic.
 */
import { describe, it, expect } from "vitest";
import { getAllArticles } from "@/content/learn/articles";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { BANNED_DRUG_NAMES } from "@/lib/content/citations";

const SLUGS = [
  "what-high-creatinine-means-and-when-to-worry",
  "how-to-prepare-for-a-blood-test",
  "understanding-liver-function-tests-sgpt-sgot",
  "what-high-uric-acid-means-gout",
  "vitamin-b12-deficiency-in-india",
];

const all = getAllArticles();
const mine = SLUGS.map((s) => all.find((a) => a.slug === s)!);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const words = (html: string) => text(html).replace(/\[[^\]]+\]/g, " ").split(/\s+/).filter(Boolean).length;

describe("Phase 10 — positive: five Content V2 articles", () => {
  it("all five exist, published to production, with a title + meta + related params", () => {
    for (const a of mine) {
      expect(a, `missing article`).toBeTruthy();
      expect(a.publishEnv ?? "production").toBe("production");
      expect(a.title.length).toBeGreaterThan(10);
      expect(a.description.length).toBeGreaterThanOrEqual(120);
      expect(a.description.length).toBeLessThanOrEqual(160);
      expect(a.relatedParameters.length).toBeGreaterThan(0);
    }
  });

  it("each is 800–1500 words with an answer-first lede and ≥4 FAQ pairs", () => {
    for (const a of mine) {
      expect(words(a.content), `${a.slug} word count`).toBeGreaterThanOrEqual(800);
      expect(words(a.content), `${a.slug} word count`).toBeLessThanOrEqual(1500);
      expect(a.content.trimStart()).toMatch(/^<p><strong>/); // answer-first
      expect((a.content.match(/<h3>/g) ?? []).length, `${a.slug} FAQ count`).toBeGreaterThanOrEqual(4);
    }
  });

  it("every article carries inline [Source, Year] citations and internal links resolve", () => {
    for (const a of mine) {
      expect(a.content).toMatch(/\[[A-Za-z][^\]]+,\s*\d{4}\]/);
      for (const c of a.relatedParameters) {
        expect(getParameterPageByCanonical(c), `${a.slug} → ${c} unresolved`).toBeTruthy();
      }
    }
  });
});

describe("Phase 10 — negative (critical): no diagnosis, no meds, no bare stat", () => {
  it("no diagnosis language and no diagnostic 'you have <disease>' ASSERTION", () => {
    for (const a of mine) {
      const t = text(a.content).toLowerCase();
      expect(t, a.slug).not.toMatch(/\bdiagnose\b/);
      // A diagnostic assertion (not a conditional "if you have diabetes"): the
      // article telling the reader they have a condition.
      expect(t, a.slug).not.toMatch(/\b(?:this means|so) you have (?:diabetes|cancer|kidney disease|liver disease|gout)\b/);
      expect(t, a.slug).not.toMatch(/\byou (?:definitely |probably )?have cancer\b/);
    }
  });

  it("names no medication (the banned-drug list)", () => {
    for (const a of mine) {
      const t = text(a.content).toLowerCase();
      for (const drug of BANNED_DRUG_NAMES) {
        expect(t.includes(drug.toLowerCase()), `${a.slug} names ${drug}`).toBe(false);
      }
    }
  });

  it("uses no percentage statistic without an adjacent citation", () => {
    for (const a of mine) {
      // Any "NN%" must sit within ~60 chars of a [citation]. (None are used, so
      // this guards against a future uncited stat creeping in.)
      const matches = [...a.content.matchAll(/\d+(?:\.\d+)?\s?%/g)];
      for (const m of matches) {
        const around = a.content.slice(Math.max(0, m.index! - 60), m.index! + 60);
        expect(/\[[^\]]+\]/.test(around), `${a.slug} uncited %`).toBe(true);
      }
    }
  });
});
