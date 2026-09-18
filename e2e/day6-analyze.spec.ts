import { test, expect } from "@playwright/test";

/**
 * Phase 6 — /analyze renders and its CTA navigates to /upload; the homepage
 * still renders its original H1 (regression proof); the /privacy-first trust-strip
 * link is visible and navigates; panel pages show the analyse CTA; no console
 * errors on the homepage.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`report analyzer (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("/analyze renders and its CTA navigates to /upload", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto("/analyze");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText("Analyse your lab report");
      await page.locator('[data-testid="analyze-cta"]').click();
      await expect(page).toHaveURL(/\/upload$/);
      expect(errors).toEqual([]);
    });

    test("homepage renders the redesigned H1 and links /privacy-first", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/");
      await expect(page.locator("h1")).toContainText("Understand the report.");

      const privacyLink = page.locator('[data-testid="privacy-first-link"] a');
      await privacyLink.scrollIntoViewIfNeeded();
      await expect(privacyLink).toBeVisible();
      await privacyLink.click();
      await expect(page).toHaveURL(/\/privacy-first$/);
      expect(errors).toEqual([]);
    });

    test("the homepage drives analyze intent via the hero + bottom CTA to /upload", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByTestId("hero-cta")).toHaveAttribute("href", "/upload");
      const bottom = page.getByTestId("bottom-cta-button");
      await bottom.scrollIntoViewIfNeeded();
      await expect(bottom).toHaveAttribute("href", "/upload");
    });

    test("panel pages show the analyse CTA to /upload", async ({ page }) => {
      await page.goto("/parameters/panels/lipid");
      const cta = page.locator('[data-testid="panel-analyze-cta"]');
      await expect(cta).toBeVisible();
      await expect(cta).toHaveAttribute("href", "/upload");
    });
  });
}
