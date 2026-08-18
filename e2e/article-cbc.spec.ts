import { test, expect, type Page } from "@playwright/test";

/**
 * Article 2 (cbc-blood-test-abbreviations) + the "Health Library" nav rename.
 * Verified at both mobile (390) and desktop (1280). The Learn dropdown is a
 * desktop pattern; at mobile the primary nav lives behind the hamburger
 * (lesson #17), so the nav assertions branch by width.
 */
const ARTICLE = "/learn/understanding-results/cbc-blood-test-abbreviations";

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
  test.describe(`cbc article + Health Library nav @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("article page satisfies a–h", async ({ page }) => {
      const errors = collectErrors(page);

      // a. 200, exactly one h1, h1 contains "CBC"
      const res = await page.goto(ARTICLE, { waitUntil: "networkidle" });
      expect(res?.status(), "status").toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toContainText("CBC");

      // b. a <table> with a <thead>
      expect(await page.locator("table thead").count()).toBeGreaterThanOrEqual(1);

      // c. an <svg> element
      expect(await page.locator("svg").count()).toBeGreaterThanOrEqual(1);

      // d. a question-form h2 or h3 (heading text ending in "?")
      const headings = await page.locator("article h2, article h3").allInnerTexts();
      expect(headings.some((h) => h.trim().endsWith("?"))).toBe(true);

      // e. "Sources"
      await expect(page.locator("body")).toContainText("Sources");

      // f. a link to /upload
      expect(await page.locator('a[href="/upload"]').count()).toBeGreaterThanOrEqual(1);

      // g. zero console errors or pageerrors
      expect(errors, errors.join(", ")).toEqual([]);

      // h. no horizontal scroll (document never wider than the viewport)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "horizontal overflow px").toBeLessThanOrEqual(1);
    });

    test("nav reads Health Library and links to /learn (i–k)", async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto("/");

      // i. the Learn dropdown trigger now reads "Health Library", not "Learn".
      await expect(page.getByTestId("nav-learn")).toHaveText("Health Library");

      if (vp.width >= 768) {
        // j. clicking it opens the dropdown; k. dropdown links to /learn.
        await page.getByTestId("nav-learn").click();
        const menu = page.getByRole("menu");
        await expect(menu).toBeVisible();
        await expect(menu.locator('a[href="/learn"]')).toHaveCount(1);
      } else {
        // Mobile: the trigger sits behind the hamburger. Opening the panel
        // (j-equivalent) reveals a /learn link (k).
        await page.getByTestId("nav-hamburger").click();
        const panel = page.getByTestId("mobile-menu");
        await expect(panel).toBeVisible();
        await expect(panel.locator('a[href="/learn"]')).toHaveCount(1);
      }

      expect(errors, errors.join(", ")).toEqual([]);
    });

    test("n. /learn lists the new article title", async ({ page }) => {
      const res = await page.goto("/learn");
      expect(res?.status()).toBe(200);
      await expect(page.locator("body")).toContainText("CBC Blood Test Abbreviations");
    });
  });
}
