import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 2 (branding) Playwright — the finalised tagline is visible in the footer
 * and on the homepage at both a phone and a desktop viewport, with no horizontal
 * scroll at 390px.
 */
const TAGLINE = "Understand your results. Ask better questions.";

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
}

for (const vp of VIEWPORTS) {
  test.describe(`branding tagline @ ${vp.name} (${vp.width}px)`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("visible on the homepage hero and in the footer", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByTestId("hero-tagline")).toBeVisible();
      await expect(page.getByTestId("hero-tagline")).toHaveText(TAGLINE);

      const footerTagline = page.getByTestId("footer-tagline");
      await footerTagline.scrollIntoViewIfNeeded();
      await expect(footerTagline).toBeVisible();
      await expect(footerTagline).toHaveText(TAGLINE);

      if (vp.name === "mobile") {
        expect(await noHorizontalScroll(page), "no h-scroll at 390px").toBe(true);
      }
    });
  });
}
