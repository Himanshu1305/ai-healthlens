import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/nav-ux-language-selector.spec.ts — NAV_UX Fix 4. The nav language selector
 * appears only on parameter routes (where it navigates to a language variant) and
 * is hidden everywhere else. Checked at a desktop width (the nav selector lives in
 * the desktop nav).
 */
function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}

test.use({ viewport: { width: 1280, height: 800 } });

const HIDDEN = ["/", "/languages", "/conditions/diabetes", "/patterns/low-hemoglobin-low-mcv", "/systems/liver"];
const VISIBLE = ["/parameters", "/parameters/hemoglobin", "/hi/parameters/hemoglobin"];

test.describe("NAV_UX Fix 4 — language selector hidden on non-parameter pages", () => {
  test("POSITIVE: hidden on every non-parameter route (no console errors)", async ({ page }) => {
    const errs = trackErrors(page);
    for (const path of HIDDEN) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByTestId("language-selector"), path).toHaveCount(0);
    }
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: visible on the parameter index + detail routes (no console errors)", async ({ page }) => {
    const errs = trackErrors(page);
    for (const path of VISIBLE) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByTestId("language-selector"), path).toBeVisible();
    }
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("EDGE: /ar/parameters/hemoglobin — selector visible and the page is RTL", async ({ page }) => {
    await page.goto("/ar/parameters/hemoglobin", { waitUntil: "networkidle" });
    await expect(page.getByTestId("language-selector")).toBeVisible();
    await expect(page.locator('[dir="rtl"]').first()).toBeVisible();
  });
});
