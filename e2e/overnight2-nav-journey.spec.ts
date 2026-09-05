import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/overnight2-nav-journey.spec.ts — OVERNIGHT2 Task 7. The Explore dropdown at
 * 390 and 1280 with a pageerror + console-error listener from step 1: open Explore,
 * assert the four canonical items are visible, navigate to Foods, come back, re-open,
 * reload — zero pageerrors throughout.
 */
function trackErrors(page: Page): { pageErrors: string[]; consoleErrors: string[] } {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

const ITEMS = ["all-articles", "parameters", "foods", "glossary"];

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  const isMobile = vp.width === 390;

  test(`explore dropdown — ${vp.name}: four items visible + navigable`, async ({ page }) => {
    const { pageErrors } = trackErrors(page);
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // 1 — homepage.
    await page.goto("/");

    // 2 — open Explore (tap hamburger then the list on mobile; click the trigger on desktop).
    const prefix = isMobile ? "mobile-explore-" : "explore-";
    const openExplore = async () => {
      if (isMobile) await page.getByTestId("nav-hamburger").click();
      else await page.getByTestId("nav-learn").click();
    };
    await openExplore();

    // 3 — all four canonical items are visible.
    for (const item of ITEMS) {
      await expect(page.getByTestId(`${prefix}${item}`)).toBeVisible();
    }

    // 4 — Foods navigates to /foods.
    await page.getByTestId(`${prefix}foods`).click();
    await expect(page).toHaveURL(/\/foods$/);
    await expect(page.locator("h1")).toBeVisible();

    // 5 — back, re-open, the dropdown still opens.
    await page.goBack();
    await page.waitForLoadState("domcontentloaded");
    await openExplore();
    await expect(page.getByTestId(`${prefix}parameters`)).toBeVisible();

    // 6 — reload, no residual errors.
    await page.reload();
    await page.waitForLoadState("domcontentloaded");

    expect(pageErrors, `pageerrors: ${pageErrors.join(" | ")}`).toEqual([]);
  });
}
