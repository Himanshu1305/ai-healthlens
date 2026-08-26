import { test, expect } from "@playwright/test";

/**
 * Review Batch 1 — Phase 1. Founder-reviewed pages no longer show the amber
 * draft banner; unreviewed pages still do. Checked at 390×844 and 1280×800 with
 * zero console errors and no horizontal scroll at mobile width.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`phase 1 draft banners (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("reviewed and unreviewed pages show the right banner state", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      // Reviewed parameter — no draft banner.
      let res = await page.goto("/parameters/hemoglobin");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByTestId("draft-banner")).toHaveCount(0);

      // Unreviewed parameter — draft banner STILL visible.
      res = await page.goto("/parameters/rbc");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByTestId("draft-banner")).toBeVisible();

      // Reviewed pillar page — no draft banner.
      res = await page.goto("/learn/reading-your-report");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByTestId("draft-banner")).toHaveCount(0);

      // No horizontal scroll at mobile width.
      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
      expect(errors).toEqual([]);
    });
  });
}
