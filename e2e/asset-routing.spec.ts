import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/asset-routing.spec.ts — regression guard for the Error 1102 ("Exceeded
 * CPU Limit") fix on Cloudflare Workers.
 *
 * The production fix (static-assets incremental cache + cache interception in
 * open-next.config.ts) is what stops the Worker re-rendering prerendered pages
 * on the 10 ms free plan. That behaviour is only observable on the deployed
 * Worker (verified via `wrangler tail`). What we CAN assert portably here — on
 * the `next start` server Playwright boots — is that the affected pages are
 * healthy: they return 200, render their h1, navigate client-side (RSC) without
 * console/page errors, and don't overflow at 390px. A broken page here would
 * also be broken (and more expensive) on the Worker.
 */

// Pages the wrangler tail flagged with CPU errors.
const PAGES = [
  "/parameters/rbc",
  "/parameters/hemoglobin",
  "/parameters/panels/cbc",
  "/learn/reading-your-report/h-and-l-flags",
];

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

/** Collect console errors + uncaught page errors for the lifetime of a page. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
}

for (const vp of VIEWPORTS) {
  test.describe(`asset-routing @ ${vp.name} (${vp.width}px)`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const path of PAGES) {
      test(`${path} → 200, renders h1, zero console errors`, async ({ page }) => {
        const errors = trackErrors(page);
        const res = await page.goto(path);
        expect(res?.status(), `HTTP status for ${path}`).toBe(200);
        await expect(page.locator("h1").first()).toBeVisible();
        if (vp.name === "mobile") {
          expect(await noHorizontalScroll(page), `no h-scroll on ${path}`).toBe(true);
        }
        expect(errors, `console/page errors on ${path}`).toEqual([]);
      });
    }

    test("click nav /parameters → /parameters/rbc works (RSC), no errors", async ({
      page,
    }) => {
      const errors = trackErrors(page);
      await page.goto("/parameters");
      await expect(page.locator("h1").first()).toBeVisible();
      // ParametersBrowser renders a Link per parameter, grouped by panel.
      const rbcLink = page.locator('a[href="/parameters/rbc"]').first();
      await rbcLink.scrollIntoViewIfNeeded();
      await rbcLink.click();
      await page.waitForURL("**/parameters/rbc");
      await expect(page.locator("h1").first()).toBeVisible();
      expect(errors, "errors during RSC navigation to rbc").toEqual([]);
    });

    test("click nav between parameter pages via a related link works (RSC)", async ({
      page,
    }) => {
      const errors = trackErrors(page);
      await page.goto("/parameters/hemoglobin");
      await expect(page.locator("h1").first()).toBeVisible();
      // Prefer the rbc related link when present; otherwise any other parameter
      // link in the related-content cluster. Either exercises client RSC nav.
      const rbc = page.locator('a[href="/parameters/rbc"]');
      const target = (await rbc.count())
        ? rbc.first()
        : page
            .locator('a[href^="/parameters/"]:not([href="/parameters/hemoglobin"])')
            .filter({ hasNot: page.locator("[href*='/panels/']") })
            .last();
      await target.scrollIntoViewIfNeeded();
      const href = await target.getAttribute("href");
      await target.click();
      await page.waitForURL(`**${href}`);
      await expect(page.locator("h1").first()).toBeVisible();
      expect(errors, "errors during related-parameter RSC navigation").toEqual([]);
    });
  });
}
