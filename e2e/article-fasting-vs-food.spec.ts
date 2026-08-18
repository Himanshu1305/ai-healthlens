import { test, expect, type Page } from "@playwright/test";

/**
 * Article 5 (fasting-vs-after-food-blood-sugar-icmr-ada-ranges) — verified at
 * mobile (390) and desktop (1280). Two data tables (ICMR/RSSDI/ADA ranges +
 * test-prep guide).
 */
const ARTICLE = "/learn/understanding-results/fasting-vs-after-food-blood-sugar-icmr-ada-ranges";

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
  test.describe(`fasting-vs-food article @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("article page checks a–h", async ({ page }) => {
      const errors = collectErrors(page);

      // a. 200, exactly one h1 containing "Blood Sugar"
      const res = await page.goto(ARTICLE, { waitUntil: "networkidle" });
      expect(res?.status(), "status").toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toContainText("Blood Sugar");

      // b. two <table> elements, each with a <thead>
      await expect(page.locator("article table")).toHaveCount(2);
      expect(await page.locator("article table thead").count()).toBe(2);

      // c. a question-form h2 or h3 (heading text ending in "?")
      const headings = await page.locator("article h2, article h3").allInnerTexts();
      expect(headings.some((h) => h.trim().endsWith("?"))).toBe(true);

      // d. "Sources"
      await expect(page.locator("body")).toContainText("Sources");

      // e. a link to /upload
      expect(await page.locator('a[href="/upload"]').count()).toBeGreaterThanOrEqual(1);

      // f. zero console errors or pageerrors
      expect(errors, errors.join(", ")).toEqual([]);

      // g. no horizontal scroll
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "horizontal overflow px").toBeLessThanOrEqual(1);

      // h. nav shows "Health Library"
      await expect(page.getByTestId("nav-learn")).toHaveText("Health Library");
    });

    test("j. /learn lists the new article title", async ({ page }) => {
      const res = await page.goto("/learn");
      expect(res?.status()).toBe(200);
      await expect(page.locator("body")).toContainText("Fasting vs After-Food Blood Sugar");
    });
  });
}
