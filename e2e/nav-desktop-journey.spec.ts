import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/nav-desktop-journey.spec.ts — the desktop nav journey at 1280×800 only, with a
 * pageerror + console-error listener from step 1 (NAV testing standard).
 *
 * Covers N1 (Explore), N2 (How it works + Security not in nav), N3/N7 (Parameters
 * mega menu), N4 (Pricing dropdown). The N5 "/compare has no pricing cards" check is
 * added in Phase 3; there is no meera dependency here.
 */
function trackErrors(page: Page): { pageErrors: string[]; consoleErrors: string[] } {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

test.use({ viewport: { width: 1280, height: 800 } });

test("desktop nav: Explore, Parameters mega menu, Pricing dropdown, Compare", async ({ page }) => {
  const { pageErrors, consoleErrors } = trackErrors(page);

  // 1 — homepage: "Explore" visible in the nav.
  await page.goto("/");
  await expect(page.getByTestId("nav-learn")).toBeVisible();
  await expect(page.getByTestId("nav-learn")).toHaveText(/Explore/);

  // 2 — "Health Library" appears nowhere in the nav.
  await expect(page.locator("header").getByText("Health Library")).toHaveCount(0);

  // 3 — hover Parameters → the mega menu (panel list) appears.
  await page.getByTestId("nav-parameters").hover();
  const mega = page.getByTestId("parameters-mega-menu");
  await expect(mega).toBeVisible();

  // 4 — iterate all panels: each is visible.
  const panelButtons = mega.locator('[data-testid^="mega-panel-"]');
  const panels = await panelButtons.all();
  expect(panels.length).toBeGreaterThan(5);
  for (const p of panels) await expect(p).toBeVisible();

  // 5 — hover the Lipid Profile panel → its parameters incl LDL Cholesterol appear.
  await mega.getByTestId("mega-panel-lipid").hover();
  const ldl = mega.getByRole("link", { name: "LDL Cholesterol", exact: true });
  await expect(ldl).toBeVisible();
  await expect(ldl).toHaveAttribute("href", "/parameters/ldl-cholesterol");

  // 6 — click LDL Cholesterol → the parameter page loads.
  await ldl.click();
  await expect(page).toHaveURL(/\/parameters\/ldl-cholesterol/);
  await expect(page.locator("h1")).toBeVisible();

  // 7 — navigate back → the nav still renders.
  await page.goBack();
  await expect(page.getByTestId("nav-learn")).toBeVisible();

  // 8 — hover Pricing → Plans and Compare free vs Pro are both visible.
  await page.getByTestId("nav-pricing").click();
  await expect(page.getByTestId("nav-pricing-plans")).toBeVisible();
  await expect(page.getByTestId("nav-pricing-plans")).toContainText(/Plans/);
  await expect(page.getByTestId("nav-pricing-compare")).toBeVisible();
  await expect(page.getByTestId("nav-pricing-compare")).toHaveText(/Compare free vs Pro/);

  // 9 — click Compare free vs Pro → /compare loads with the feature table visible.
  await page.getByTestId("nav-pricing-compare").click();
  await expect(page).toHaveURL(/\/compare/);
  await expect(page.getByTestId("compare-table")).toBeVisible();

  // 10 — /compare has NO pricing cards (N5); it has one clear "See pricing →" link.
  await expect(page.getByTestId("plan-price")).toHaveCount(0);
  await expect(page.getByTestId("plan-free")).toHaveCount(0);
  await expect(page.getByTestId("plan-pro")).toHaveCount(0);
  await expect(page.getByTestId("see-pricing-link")).toBeVisible();

  // 11 — How it works is NOT in the nav.
  await page.goto("/");
  await expect(page.locator("header").getByRole("link", { name: /^How it works$/ })).toHaveCount(0);
  // 12 — Security is NOT in the nav.
  await expect(page.locator("header").getByRole("link", { name: /^Security$/ })).toHaveCount(0);

  // 13 — the mega menu opens for signed-out users (this session is signed out).
  await page.getByTestId("nav-parameters").hover();
  await expect(page.getByTestId("parameters-mega-menu")).toBeVisible();

  // 14 — reload → nav renders correctly.
  await page.reload();
  await expect(page.getByTestId("nav-learn")).toBeVisible();

  // 15 — the parameter list scrolls WITHIN its container (CBC has 21 params).
  await page.getByTestId("nav-parameters").hover();
  await page.getByTestId("mega-panel-cbc").hover();
  const scrollable = await page.getByTestId("mega-params").evaluate(
    (el) => el.scrollHeight > el.clientHeight + 1,
  );
  expect(scrollable).toBe(true);
  // …and the page itself has no horizontal scroll.
  const noXScroll = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(noXScroll).toBe(true);

  // 16 — zero console errors and pageerrors.
  expect(pageErrors, pageErrors.join("\n")).toEqual([]);
  expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
});
