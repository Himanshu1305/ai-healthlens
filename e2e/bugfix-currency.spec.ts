import { test, expect } from "@playwright/test";
import { planAmountsForDisplay } from "../lib/payments/plans";

/**
 * e2e/bugfix-currency.spec.ts — BUG 4/5. The pricing page shows ONLY the
 * visitor's currency (from cf-ipcountry), keeps both in the DOM for
 * cacheability, has no "≈ other currency" line, and shows the toggle only to
 * admins (a non-admin visitor here never sees it).
 */

// The displayed monthly price is derived from the SAME window-aware source of
// truth the page uses (planAmountsForDisplay), so this stays correct on both
// sides of the founding window (₹199/$4.99 founding → ₹299/$7.99 standard after
// 30 Sep 2026) — never a hardcoded amount that goes stale.
const DISPLAY = planAmountsForDisplay();
const INR_MONTHLY = `₹${Math.round(DISPLAY.amounts.INR.monthly / 100)}`;
const USD_MONTHLY = `$${(DISPLAY.amounts.USD.monthly / 100).toFixed(2)}`;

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
      await expect(page.getByTestId("amount-INR").first()).toBeVisible();
      // The USD amount is HIDDEN (in the DOM for cacheability, not visible).
      await expect(page.getByTestId("amount-USD").first()).toBeHidden();
      // The VISIBLE text (innerText excludes display:none) has ₹, never $.
      const visible = await page.locator("body").innerText();
      expect(visible).toContain(INR_MONTHLY);
      expect(visible).not.toContain(USD_MONTHLY);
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
      await expect(page.getByTestId("amount-USD").first()).toBeVisible();
      await expect(page.getByTestId("amount-INR").first()).toBeHidden();
      const visible = await page.locator("body").innerText();
      expect(visible).toContain(USD_MONTHLY);
      expect(visible).not.toContain(INR_MONTHLY);
      await expect(page.getByTestId("currency-toggle")).toHaveCount(0);
      await context.close();
    });
  });
}
