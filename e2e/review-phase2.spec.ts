import { test, expect } from "@playwright/test";

/**
 * Review Batch 1 — Phase 2. platelet-count and hematocrit-pcv render the warm
 * opening note and grouped doctor questions at both viewports, with no console
 * errors and no horizontal scroll at 390px.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const PAGES = [
  { slug: "platelet-count", h1: "Platelet Count" },
  { slug: "hematocrit-pcv", h1: "Hematocrit" },
];

for (const vp of VIEWPORTS) {
  test.describe(`phase 2 tone fixes (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const pg of PAGES) {
      test(`${pg.slug} renders warm opener + grouped questions`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(e.message));

        const res = await page.goto(`/parameters/${pg.slug}`);
        expect(res?.status()).toBe(200);
        await expect(page.locator("h1")).toContainText(pg.h1);

        // Warm opening acknowledgment is visible.
        await expect(page.getByTestId("opening-note")).toBeVisible();

        // Grouped doctor questions: the section and its first group are visible.
        const qs = page.getByTestId("doctor-questions");
        await expect(qs).toBeVisible();
        await expect(qs.locator("h3").first()).toBeVisible();
        // First group's questions are visible; remaining groups are in the DOM.
        await expect(qs.locator("li").first()).toBeVisible();
        expect(await qs.locator("li").count()).toBeGreaterThanOrEqual(4);

        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
        expect(errors).toEqual([]);
      });
    }
  });
}
