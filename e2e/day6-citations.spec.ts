import { test, expect } from "@playwright/test";

/**
 * Phase 3 — source-in-title renders in the browser tab + H1; the Sources section
 * is visible at the page bottom at both viewports.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`source-in-title + sources (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("HbA1c shows ADA & RSSDI in the title tab and H1", async ({ page }) => {
      await page.goto("/parameters/hba1c");
      await expect(page).toHaveTitle(/ADA & RSSDI Thresholds/);
      await expect(page.locator("h1")).toContainText("ADA & RSSDI Thresholds");
    });

    test("eGFR shows KDIGO in the title and H1", async ({ page }) => {
      await page.goto("/parameters/egfr");
      await expect(page).toHaveTitle(/KDIGO Thresholds/);
      await expect(page.locator("h1")).toContainText("KDIGO");
    });

    test("Sources section is present at the bottom (ADA listed for HbA1c)", async ({ page }) => {
      await page.goto("/parameters/hba1c");
      const sources = page.locator('[data-testid="sources"]');
      await expect(sources).toHaveCount(1);
      // Disclosure keeps content in the DOM; assert the body is named.
      await expect(sources).toContainText("ADA");
      await expect(sources).toContainText("RSSDI");
    });

    test("a non-governed parameter keeps the plain title", async ({ page }) => {
      await page.goto("/parameters/creatinine");
      await expect(page).toHaveTitle(/What It Means in Your Blood Test/);
    });
  });
}
