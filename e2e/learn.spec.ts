import { test, expect } from "@playwright/test";

const ARTICLE = "/learn/understanding-results/what-does-ldl-cholesterol-mean";

test.describe("learn pages", () => {
  test("hub, category, and article render 200 with h1", async ({ page }) => {
    for (const path of ["/learn", "/learn/understanding-results", ARTICLE]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });

  test("article has no draft banner (reviewed — Batch 2), plus disclaimer and an upload CTA", async ({ page }) => {
    await page.goto(ARTICLE);
    // Batch 2, Phase 2: the article is founder-reviewed, so no draft banner
    // shows in staging; production suppresses it regardless.
    await expect(page.getByTestId("draft-banner")).toHaveCount(0);
    await expect(page.getByTestId("medical-disclaimer").first()).toBeVisible();
    const cta = page.getByTestId("learn-cta").getByRole("link");
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "/upload");
  });

  test("article JSON-LD is an Article", async ({ page }) => {
    await page.goto(ARTICLE);
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ld).toContain('"@type":"Article"');
  });

  test("invalid category/slug → 404", async ({ page }) => {
    const res = await page.goto("/learn/invalid-category/invalid-slug");
    expect(res?.status()).toBe(404);
  });
});
