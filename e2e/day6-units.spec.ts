import { test, expect } from "@playwright/test";

/**
 * Phase 2 — unit toggle is visible + clickable at both viewports, changes the
 * displayed values, persists across a client-side navigation to another
 * parameter page, and is absent (without erroring) where there is no SI
 * conversion.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`unit toggle (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("toggle switches the displayed values (glucose)", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/parameters/fasting-glucose");
      const toggle = page.locator('[data-testid="unit-toggle"]');
      await expect(toggle).toBeVisible();

      const firstPrimary = page.locator('[data-testid="unit-primary"]').first();
      await expect(firstPrimary).toContainText("mg/dL");

      await toggle.click();
      await expect(firstPrimary).toContainText("mmol/L");
      await expect(toggle).toHaveAttribute("data-system", "si");

      await toggle.click();
      await expect(firstPrimary).toContainText("mg/dL");
      expect(errors).toEqual([]);
    });

    test("toggle choice persists across client-side navigation", async ({ page }) => {
      await page.goto("/parameters/fasting-glucose");
      await page.locator('[data-testid="unit-toggle"]').click();
      await expect(page.locator('[data-testid="unit-toggle"]')).toHaveAttribute("data-system", "si");

      // Navigate to another parameter page WITHIN the /parameters layout (the
      // provider stays mounted, so the SI choice must survive). Route via the
      // index to avoid depending on a specific related-link being present.
      await page.locator('[data-testid="footer-learn"] a[href="/parameters"]').click();
      await expect(page).toHaveURL(/\/parameters$/);
      await page.locator('a[href="/parameters/hba1c"]').first().click();
      await expect(page).toHaveURL(/\/parameters\/hba1c$/);
      // The provider kept the SI choice — the converter shows SI as primary.
      await expect(page.locator('[data-testid="unit-toggle"]')).toHaveAttribute("data-system", "si");
      await expect(page.locator('[data-testid="unit-primary"]').first()).toContainText("mmol/mol");
    });

    test("a parameter with no SI conversion shows no toggle and does not error", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/parameters/tsh");
      await expect(page.locator('[data-testid="unit-converter"]')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
