import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/nav-ux-languages-dropdown.spec.ts — NAV_UX Fix 3. The redundant in-page
 * language-selector dropdown is removed from /languages (the 9 cards already
 * select a language); the selector remains on parameter pages.
 */
function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}

test.describe("NAV_UX Fix 3 — /languages dropdown removal", () => {
  test("POSITIVE: /languages loads without the redundant in-page dropdown", async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto("/languages", { waitUntil: "networkidle" });
    await expect(page.getByTestId("languages-h1")).toBeVisible();
    await expect(page.getByTestId("languages-selector-slot")).toHaveCount(0);
    // NEGATIVE: no console/page errors after the removal.
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: the 9 language cards are still present and clickable", async ({ page }) => {
    await page.goto("/languages", { waitUntil: "networkidle" });
    const cards = page.getByTestId("language-card");
    expect(await cards.count()).toBe(10); // English + 9
    // The Hindi card navigates to its parameter index.
    await page.locator('[data-testid="language-card"][data-lang="hi"] a').click();
    await expect(page).toHaveURL(/\/hi\/parameters$/);
  });

  test("POSITIVE: the language selector still works on /parameters/hemoglobin", async ({ page }) => {
    // The nav selector lives in the desktop nav (hidden md:flex), so check at a
    // desktop width; on parameter pages it must remain visible.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters/hemoglobin", { waitUntil: "networkidle" });
    await expect(page.getByTestId("language-selector")).toBeVisible();
  });
});
