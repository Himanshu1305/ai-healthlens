import { test, expect } from "@playwright/test";

/**
 * Phase 5 — each format guide renders at both viewports; the non-affiliation
 * disclaimer is visible (not behind an accordion); guides are reachable from the
 * mechanics pillar by clicking; no console errors.
 */

const FORMAT_SLUGS = [
  "reference-range-column",
  "previous-visit-columns",
  "panel-grouped-multipage",
  "method-and-flag-columns",
];

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`format guides (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("each guide renders with a visible non-affiliation disclaimer", async ({ page }) => {
      for (const slug of FORMAT_SLUGS) {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        const res = await page.goto(`/learn/reading-your-report/formats/${slug}`);
        expect(res?.status(), slug).toBe(200);
        await expect(page.locator("h1")).toBeVisible();
        const disclaimer = page.locator('[data-testid="format-disclaimer"]');
        await expect(disclaimer).toBeVisible();
        await expect(disclaimer).toContainText("not affiliated");
        expect(errors, slug).toEqual([]);
      }
    });

    test("the formats index lists the guides with a visible disclaimer", async ({ page }) => {
      await page.goto("/learn/reading-your-report/formats");
      await expect(page.locator('[data-testid="format-disclaimer"]')).toBeVisible();
      await expect(page.locator('[data-testid="formats-list"] a')).toHaveCount(FORMAT_SLUGS.length);
    });
  });
}

test.describe("format guides — reachable by clicking from the pillar", () => {
  test("pillar → formats index → a guide", async ({ page }) => {
    await page.goto("/learn/reading-your-report");
    await page.locator('[data-testid="pillar-formats-link"]').click();
    await expect(page).toHaveURL(/\/formats$/);
    await page
      .locator('[data-testid="formats-list"] a[href$="/reference-range-column"]')
      .click();
    await expect(page).toHaveURL(/reference-range-column$/);
    await expect(page.locator('[data-testid="format-disclaimer"]')).toBeVisible();
  });
});
