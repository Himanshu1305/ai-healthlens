import { describe, expect, it } from "vitest";
import { homepageSource } from "./_homepage";
import { readFileSync, existsSync } from "node:fs";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { findArticleBySlug } from "@/content/learn/articles";

// Every homepage Explore link must resolve to a live page (no new 404s).
describe("homepage Explore links", () => {
  const src = readFileSync("components/home/ExploreLinks.tsx", "utf8");
  const hrefs = [...src.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
  it("has hubs, popular tests and guides", () => {
    expect(hrefs.length).toBeGreaterThanOrEqual(30);
    expect(homepageSource()).toContain("<ExploreLinks ");
  });
  it("every parameter link is a real parameter page", () => {
    const slugs = new Set(PARAMETER_PAGES.map((p) => p.slug));
    for (const h of hrefs.filter((h) => h.startsWith("/parameters/"))) {
      expect(slugs.has(h.split("/")[2]), h).toBe(true);
    }
  });
  it("every guide and hub link resolves", () => {
    for (const h of hrefs.filter((h) => h.startsWith("/learn/understanding-results/"))) {
      expect(findArticleBySlug(h.split("/").pop()!), h).toBeTruthy();
    }
    for (const h of hrefs.filter((h) => !h.startsWith("/parameters/") && !h.startsWith("/learn/understanding-results/"))) {
      const seg = h.slice(1);
      expect(existsSync(`app/${seg}/page.tsx`) || existsSync(`app/(marketing)/${seg}/page.tsx`), h).toBe(true);
    }
  });
});
