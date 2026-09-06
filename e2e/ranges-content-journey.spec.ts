/**
 * e2e/ranges-content-journey.spec.ts — RANGES content journey (C1, C3–C9), both
 * viewports, with a pageerror + console-error listener bound from step 1. All
 * public pages, so no seeding.
 *
 * The /pricing steps (C11–C13) are added in Phase 7 when the pricing page changes.
 */
import { test, expect, type Page } from "@playwright/test";

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  const isMobile = vp.width === 390;

  test.describe(`ranges content journey — ${vp.name}`, () => {
    async function openNav(page: Page) {
      if (isMobile) {
        await page.getByTestId("nav-hamburger").click();
        await expect(page.getByTestId("mobile-menu")).toBeVisible();
      }
    }
    const navLink = (page: Page, d: string, m: string) => page.getByTestId(isMobile ? m : d);

    test("how-it-works, privacy-first and the nav are corrected", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1 — open /how-it-works from the footer (NAV N2 moved it out of the nav).
      await page.goto("/");
      await page.locator('footer a[href="/how-it-works"]').first().click();
      await expect(page).toHaveURL(/\/how-it-works/);

      // 2 — "vault" appears nowhere on the page.
      expect((await page.locator("body").innerText()).toLowerCase()).not.toContain("vault");

      // 3 — the lab-range explanation (C3) is visible.
      await expect(page.getByText(/Every lab calibrates its own equipment/i)).toBeVisible();

      // 4 — the no-training FAQ (C5) is visible.
      await expect(page.getByText(/Is my data used to train AI models\?/i)).toBeVisible();
      await expect(page.getByText(/training on submitted content is contractually prohibited/i)).toBeVisible();

      // 5 — /privacy-first: neither self-defeating security disclaimer (C6).
      await page.goto("/privacy-first");
      const body = (await page.locator("body").innerText()).toLowerCase();
      expect(body).not.toContain("no online service can promise perfect security");
      expect(body).not.toContain("we won't pretend otherwise");

      // 6 — the compliance section says "Which privacy laws apply" not HIPAA-compliant (C7).
      // The phrase renders BOTH as the section <h2> and as an FAQ <dt> (dual-DOM),
      // so scope to the heading role — precise, and avoids a strict-mode match on two.
      await expect(
        page.getByRole("heading", { name: /Which privacy laws apply to ReadMyReport/i }),
      ).toBeVisible();
      expect(body).not.toContain("is this hipaa compliant");

      // 7 — /pricing: no feature comparison table (C11); Meera link via /compare;
      //     the critical-safety FAQ is gone (C12).
      await page.goto("/pricing");
      await expect(page.locator("table")).toHaveCount(0);
      const pricingBody = (await page.locator("body").innerText()).toLowerCase();
      expect(pricingBody).not.toContain("are critical safety alerts free");
      expect(pricingBody).not.toContain("is safety information ever behind a paywall");

      // 8 — the link to /compare is visible; /compare lists Meera under Pro (C13).
      await expect(page.getByTestId("compare-page-link")).toBeVisible();
      await page.getByTestId("compare-page-link").click();
      await expect(page).toHaveURL(/\/compare/);
      await expect(page.getByText(/Ask Meera/i).first()).toBeVisible();

      // 9 — "Why us" is in the nav; /privacy-first is NOT in the nav (C8).
      await page.goto("/");
      await openNav(page);
      await expect(navLink(page, "nav-why", "mobile-nav-why")).toBeVisible();
      await expect(page.getByTestId("nav-privacy")).toHaveCount(0);
      await expect(page.getByTestId("mobile-nav-privacy")).toHaveCount(0);

      // 10 — zero console errors and pageerrors.
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });
  });
}
