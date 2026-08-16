import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 1 — exact-value bands render, are interactive, and expose the exact
 * searched values in text at both viewports; a parameter without bands shows the
 * honest fallback; the page is reachable by CLICKING from the nav.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`value bands (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("HbA1c renders a band table with exact values, no console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      const res = await page.goto("/parameters/hba1c");
      expect(res?.status()).toBe(200);

      // Real <table> markup (AI engines extract tables).
      const table = page.locator('[data-testid="band-table"]').first();
      await expect(table).toBeVisible();
      await expect(table.locator("th")).toHaveCount(3);

      // Exact searched values appear in the rendered text.
      const body = await page.locator("body").innerText();
      for (const v of ["5.7", "6.5", "6.9"]) expect(body).toContain(v);

      // No horizontal scroll at mobile width.
      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
      expect(errors).toEqual([]);
    });

    test("band anchor links jump to the band subsection", async ({ page }) => {
      await page.goto("/parameters/hba1c");
      const toc = page.locator('[data-testid="value-bands"] nav a').first();
      await expect(toc).toBeVisible();
      await toc.click();
      await expect(page).toHaveURL(/#band-/);
    });

    test("sex-specific parameter (Hemoglobin) renders two band tables", async ({ page }) => {
      await page.goto("/parameters/hemoglobin");
      await expect(page.locator('[data-testid="band-table"]')).toHaveCount(2);
      await expect(page.locator('[data-testid="band-scope"]').first()).toBeVisible();
    });

    test("a parameter without bands shows the honest fallback", async ({ page }) => {
      await page.goto("/parameters/tsh");
      const fallback = page.locator('[data-testid="no-bands-fallback"]');
      await expect(fallback).toBeVisible();
      await expect(fallback).toContainText("no widely-accepted set of value bands");
      await expect(page.locator('[data-testid="band-table"]')).toHaveCount(0);
    });
  });
}

test.describe("value bands — reachable by clicking from nav", () => {
  test("Parameters nav → a parameter → its band table", async ({ page }: { page: Page }) => {
    await page.goto("/");
    // Footer "Parameters" link is visible at both viewports (desktop nav is
    // behind the hamburger at 390px) — one click to the index.
    await page.locator('[data-testid="footer-learn"] a[href="/parameters"]').click();
    await expect(page).toHaveURL(/\/parameters$/);
    // The index links each parameter by href (accessible name includes aka).
    await page.locator('a[href="/parameters/hba1c"]').first().click();
    await expect(page).toHaveURL(/\/parameters\/hba1c$/);
    await expect(page.locator('[data-testid="band-table"]').first()).toBeVisible();
  });
});
