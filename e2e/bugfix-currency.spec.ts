import { test, expect } from "@playwright/test";

/**
 * e2e/bugfix-currency.spec.ts — BUG 4/5. The pricing page shows ONLY the
 * visitor's currency (from cf-ipcountry), keeps both in the DOM for
 * cacheability, has no "≈ other currency" line, and shows the toggle only to
 * admins (a non-admin visitor here never sees it).
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

for (const vp of VIEWPORTS) {
  test.describe(`currency display (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("an India visitor sees INR and no USD in the visible text", async ({
      browser,
    }) => {
      const context = await browser.newContext({
        extraHTTPHeaders: { "cf-ipcountry": "IN" },
        viewport: { width: vp.width, height: vp.height },
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/pricing");
      // Client resolves currency from /api/pricing-context (cf-ipcountry=IN).
      await expect(page.getByText(/₹299/).first()).toBeVisible();
      // No USD in the VISIBLE text (the $ amount is hidden, not removed).
      await expect(page.getByText(/\$7\.99/)).toHaveCount(0);
      await expect(page.getByTestId("amount-USD").first()).toBeHidden();
      // Both currencies remain in the DOM (cacheability).
      expect(await page.getByTestId("amount-INR").count()).toBeGreaterThan(0);
      expect(await page.getByTestId("amount-USD").count()).toBeGreaterThan(0);
      // Non-admin → no toggle.
      await expect(page.getByTestId("currency-toggle")).toHaveCount(0);

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
      await context.close();
    });

    test("a US visitor sees USD and no INR in the visible text", async ({
      browser,
    }) => {
      const context = await browser.newContext({
        extraHTTPHeaders: { "cf-ipcountry": "US" },
        viewport: { width: vp.width, height: vp.height },
      });
      const page = await context.newPage();
      await page.goto("/pricing");
      await expect(page.getByText(/\$7\.99/).first()).toBeVisible();
      await expect(page.getByText(/₹299/)).toHaveCount(0);
      await expect(page.getByTestId("amount-INR").first()).toBeHidden();
      await expect(page.getByTestId("currency-toggle")).toHaveCount(0);
      await context.close();
    });
  });
}
