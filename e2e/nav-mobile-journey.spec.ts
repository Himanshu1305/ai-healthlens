import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/nav-mobile-journey.spec.ts — the mobile nav journey at 390×844 only, with a
 * pageerror + console-error listener from step 1 (NAV testing standard).
 *
 * Covers the hamburger, the Parameters accordion (tap, never hover — N3/N7), and
 * no-horizontal-scroll at 390px. The /meera Pro-callout steps (9–10) are added in
 * Phase 4 once that page is rebuilt.
 */
function trackErrors(page: Page): { pageErrors: string[]; consoleErrors: string[] } {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

async function noXScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

test.use({ viewport: { width: 390, height: 844 } });

test("mobile nav: hamburger → Parameters accordion → parameter page", async ({ page }) => {
  const { pageErrors, consoleErrors } = trackErrors(page);

  // 1 — homepage: the hamburger is visible.
  await page.goto("/");
  await expect(page.getByTestId("nav-hamburger")).toBeVisible();

  // 2 — no horizontal scroll on the homepage.
  expect(await noXScroll(page)).toBe(true);

  // 3 — open the hamburger → the mobile nav opens.
  await page.getByTestId("nav-hamburger").click();
  await expect(page.getByTestId("mobile-menu")).toBeVisible();
  expect(await noXScroll(page)).toBe(true);

  // 4 — tap Parameters → the panel accordion expands.
  await page.getByTestId("mobile-nav-parameters").click();
  await expect(page.getByTestId("mobile-panel-list")).toBeVisible();

  // 5 — iterate all panels: each toggle is visible.
  const panelToggles = page.locator('button[data-testid^="mobile-panel-"]');
  const toggles = await panelToggles.all();
  expect(toggles.length).toBeGreaterThan(5);
  for (const t of toggles) await expect(t).toBeVisible();

  // 6 — tap Lipid Profile → its parameters appear.
  await page.getByTestId("mobile-panel-lipid").click();
  const lipidParams = page.getByTestId("mobile-panel-params-lipid");
  await expect(lipidParams).toBeVisible();
  const ldl = lipidParams.getByRole("link", { name: "LDL Cholesterol", exact: true });
  await expect(ldl).toBeVisible();
  await expect(ldl).toHaveAttribute("href", "/parameters/ldl-cholesterol");

  // 8 — the menu is still open (tap toggled the accordion, it did NOT close the menu).
  await expect(page.getByTestId("mobile-menu")).toBeVisible();
  expect(await noXScroll(page)).toBe(true);

  // 7 — tap LDL Cholesterol → the parameter page loads.
  await ldl.click();
  await expect(page).toHaveURL(/\/parameters\/ldl-cholesterol/);
  await expect(page.locator("h1")).toBeVisible();

  // 9 — /meera: the Pro callout is visible in the hero, above the fold (no scroll).
  await page.goto("/meera");
  const callout = page.getByTestId("meera-upsell");
  await expect(callout).toBeVisible();
  await expect(callout).toBeInViewport();
  await expect(callout).toContainText(/Meera is available on the Pro plan/);

  // 10 — the old confusing copy ("Meera is a Pro feature") does NOT appear.
  await expect(page.getByText("Meera is a Pro feature")).toHaveCount(0);

  // 11 — no horizontal scroll on the parameter page and on /meera at 390px.
  expect(await noXScroll(page)).toBe(true);

  // 12 — zero console errors and pageerrors.
  expect(pageErrors, pageErrors.join("\n")).toEqual([]);
  expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
});
