import { test, expect, type Page } from "@playwright/test";

/**
 * Article 4 (why-blood-test-results-vary-between-tests) — verified at mobile
 * (390) and desktop (1280). Two data tables (pre-analytical factors + stable
 * vs variable tests).
 */
const ARTICLE = "/learn/understanding-results/why-blood-test-results-vary-between-tests";

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/favicon|net::ERR|Failed to load resource/i.test(text)) return;
    errors.push(`console: ${text}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

for (const vp of VIEWPORTS) {
  test.describe(`why-vary article @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("article page checks", async ({ page }) => {
      const errors = collectErrors(page);

      // 200
      const res = await page.goto(ARTICLE, { waitUntil: "networkidle" });
      expect(res?.status(), "status").toBe(200);

      // exactly one h1 containing "Blood Test Results"
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toContainText("Blood Test Results");

      // two <table> elements, each with a <thead>
      await expect(page.locator("article table")).toHaveCount(2);
      expect(await page.locator("article table thead").count()).toBe(2);

      // FAQ section present
      await expect(page.locator("body")).toContainText("Frequently asked questions");

      // Sources section present
      await expect(page.locator("body")).toContainText("Sources");

      // Upload CTA link present
      expect(await page.locator('a[href="/upload"]').count()).toBeGreaterThanOrEqual(1);

      // zero console errors / pageerrors
      expect(errors, errors.join(", ")).toEqual([]);

      // no horizontal scroll
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "horizontal overflow px").toBeLessThanOrEqual(1);

      // nav shows "Health Library"
      await expect(page.getByTestId("nav-learn")).toHaveText("Health Library");
    });
  });
}
