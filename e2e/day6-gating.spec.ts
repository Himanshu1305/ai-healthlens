import { test, expect } from "@playwright/test";

/**
 * Phase 7 — staging behaviour (this suite builds with the local staging env, so
 * the gated cancer-marker pages RENDER normally). The production gate (404,
 * sitemap/robots/index/llms exclusion) is proven by tests/day6-gating.test.ts,
 * the local production build check in the Phase-7 report, and the deployed-site
 * verification in Phase 8.
 */

const GATED = ["psa", "beta-hcg", "thyroglobulin"];

test.describe("cancer markers — staging renders them normally", () => {
  test("each gated marker page renders (staging)", async ({ page }) => {
    for (const slug of GATED) {
      const res = await page.goto(`/parameters/${slug}`);
      expect(res?.status(), slug).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
    }
  });

  test("the sitemap includes them in staging", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    for (const slug of GATED) expect(xml).toContain(`/parameters/${slug}`);
  });

  test("robots does NOT disallow them in staging", async ({ request }) => {
    const txt = await (await request.get("/robots.txt")).text();
    for (const slug of GATED) expect(txt).not.toContain(`Disallow: /parameters/${slug}`);
  });
});
