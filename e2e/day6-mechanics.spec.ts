import { test, expect } from "@playwright/test";

/**
 * Phase 4 — the report-mechanics pillar and all sub-pages render at both
 * viewports; the annotated dummy report is visible with readable callouts and no
 * overflow at 390px; the cluster is reachable by clicking Learn in the nav; and
 * a parameter page links to the pillar.
 */

const SUB_SLUGS = [
  "biological-reference-interval",
  "h-and-l-flags",
  "values-printed-in-red",
  "the-method-column",
  "why-ranges-differ-between-labs",
  "sample-type",
  "previous-results-columns",
];

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`report mechanics (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("pillar renders with the annotated dummy report, no overflow", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      const res = await page.goto("/learn/reading-your-report");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText("How to read a blood test report");

      const dummy = page.locator('[data-testid="dummy-report"]');
      await expect(dummy).toBeVisible();
      await expect(dummy.locator('[data-testid="dummy-report-table"]')).toBeVisible();
      // Every callout has readable text.
      const callouts = page.locator('[data-testid="report-callouts"] li');
      await expect(callouts).toHaveCount(6);
      await expect(callouts.first()).toBeVisible();

      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
      expect(errors).toEqual([]);
    });

    test("all seven sub-pages render", async ({ page }) => {
      for (const slug of SUB_SLUGS) {
        const res = await page.goto(`/learn/reading-your-report/${slug}`);
        expect(res?.status(), slug).toBe(200);
        await expect(page.locator("h1")).toBeVisible();
        await expect(page.locator('[data-testid="answer"]')).toBeVisible();
      }
    });
  });
}

test.describe("report mechanics — reachable by clicking", () => {
  // The Learn dropdown is the desktop nav affordance (mobile uses the hamburger).
  test.use({ viewport: { width: 1280, height: 800 } });
  test("Learn dropdown → reading your report", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("nav-learn").click();
    await page.getByRole("menuitem", { name: "Reading your report" }).click();
    await expect(page).toHaveURL(/\/learn\/reading-your-report$/);
    await expect(page.locator('[data-testid="dummy-report"]')).toBeVisible();
  });

  test("pillar → a sub-page by clicking the cluster list", async ({ page }) => {
    await page.goto("/learn/reading-your-report");
    await page
      .locator('[data-testid="mechanics-cluster"] a[href="/learn/reading-your-report/h-and-l-flags"]')
      .click();
    await expect(page).toHaveURL(/h-and-l-flags$/);
    await expect(page.locator("h1")).toContainText("H and L markers");
  });

  test("parameter page → mechanics pillar link works", async ({ page }) => {
    await page.goto("/parameters/hba1c");
    await page
      .locator('[data-testid="reading-report-link"] a[href="/learn/reading-your-report"]')
      .click();
    await expect(page).toHaveURL(/\/learn\/reading-your-report$/);
  });
});
