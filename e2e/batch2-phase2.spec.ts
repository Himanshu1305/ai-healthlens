import { test, expect } from "@playwright/test";

/**
 * Batch 2, Phase 2 — the amber "Draft — pending review" banner is gone from
 * every content page (all content is founder-reviewed; production suppresses it
 * regardless). Verified at 390×844 and 1280×800 with zero console errors and no
 * horizontal scroll at mobile width. At least one page is reached by CLICKING
 * from the /parameters index rather than typing its URL.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const NO_BANNER_PAGES = [
  "/parameters/hemoglobin",
  "/parameters/hba1c",
  "/parameters/rbc", // was still draft at end of Batch 1 — now clean
  "/learn/reading-your-report",
];

for (const vp of VIEWPORTS) {
  test.describe(`batch2 phase2 draft-banner suppression (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("content pages have no draft banner, one h1, no console errors", async ({ page }) => {
      for (const path of NO_BANNER_PAGES) {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(e.message));

        const res = await page.goto(path);
        expect(res?.status(), path).toBe(200);
        await expect(page.locator("h1"), path).toHaveCount(1);
        await expect(page.getByTestId("draft-banner"), path).toHaveCount(0);
        // No "Draft"/"pending review" text anywhere on the page.
        await expect(page.locator("body"), path).not.toContainText(/pending review/i);

        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW, path).toBeLessThanOrEqual(vp.width + 1);
        expect(errors, path).toEqual([]);
      }
    });

    test("reach a parameter page by CLICKING from the index — no banner, no console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/parameters");
      // Click the first link that navigates to a specific parameter page.
      const link = page.locator('a[href^="/parameters/"]').first();
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(/\/parameters\/[a-z0-9-]+/);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByTestId("draft-banner")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
