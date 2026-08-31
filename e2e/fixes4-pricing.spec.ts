/**
 * e2e/fixes4-pricing.spec.ts — finding L: /pricing shows free, monthly, annual
 * and founding, clearly. The founding window note is shown. Public page (no DB).
 * Both viewports, no horizontal scroll at 390px, zero console errors.
 */
import { test, expect } from "@playwright/test";

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test(`pricing shows free, monthly, annual, founding — ${vp.name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    await page.setViewportSize({ width: vp.width, height: vp.height });

    await page.goto("/pricing");

    // All four options visible.
    await expect(page.getByTestId("plan-free")).toBeVisible();
    await expect(page.getByTestId("plan-pro")).toBeVisible();
    await expect(page.getByTestId("plan-founding")).toBeVisible();
    // Monthly + annual are first-class, visible controls.
    await expect(page.getByTestId("plan-monthly")).toBeVisible();
    await expect(page.getByTestId("plan-annual")).toBeVisible();

    // The founding window note is shown.
    await expect(page.getByTestId("founding-note")).toContainText(/30 September 2026/);
    await expect(page.getByTestId("founding-note")).toContainText(/locked for the life/i);

    // Selecting annual surfaces the saving vs monthly.
    await page.getByTestId("plan-annual").click();
    await expect(page.getByTestId("annual-save")).toBeVisible();

    if (vp.width === 390) {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      ).toBe(true);
    }
    expect(errors, errors.join("\n")).toEqual([]);
  });
}
