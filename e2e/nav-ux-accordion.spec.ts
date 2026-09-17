import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/nav-ux-accordion.spec.ts — NAV_UX Fix 2 (/parameters panel accordion).
 * Public page, no auth. pageerror listener from step 1; toBeVisible() not DOM
 * presence; both viewports.
 */
const SHOTS = "screenshots/nav-ux";

function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}

// A parameter that lives only in CBC (for the "expand shows params" checks).
const HB_TILE = 'a[href="/parameters/hemoglobin"]';

test.describe("NAV_UX Fix 2 — /parameters panel accordion", () => {
  test("POSITIVE: panel card grid renders at 1280 and 390 without overflow (initial: all collapsed)", async ({ page }) => {
    const errs = trackErrors(page);
    for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.goto("/parameters", { waitUntil: "networkidle" });
      await expect(page.getByTestId("panel-card").first()).toBeVisible();
      // NEGATIVE: all collapsed on first load — no panel is open (its clipped
      // tiles stay in the DOM for the animation, so assert on the open state).
      await expect(page.locator('[data-testid="panel-card"][data-open="true"]')).toHaveCount(0);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      expect(overflow, `overflow ${vp.width}`).toBe(false);
      if (vp.width === 1280) await page.screenshot({ path: `${SHOTS}/fix2-parameters-1280-collapsed.png`, fullPage: true });
      else await page.screenshot({ path: `${SHOTS}/fix2-parameters-390-one-open-before.png`, fullPage: false });
    }
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: clicking a panel card expands its parameters, clicking again collapses", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    const cbc = page.getByTestId("panel-card-button-cbc");
    await cbc.click();
    await expect(page.locator('[data-panel="cbc"]')).toHaveAttribute("data-open", "true");
    await expect(page.locator(HB_TILE)).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix2-parameters-390-one-open.png`, fullPage: false });
    await cbc.click();
    await expect(page.locator('[data-panel="cbc"]')).toHaveAttribute("data-open", "false");
  });

  test("POSITIVE: two panels can be open simultaneously (CBC + Lipid), shot", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("panel-card-button-cbc").click();
    await page.getByTestId("panel-card-button-lipid").click();
    await expect(page.locator('[data-panel="cbc"]')).toHaveAttribute("data-open", "true");
    await expect(page.locator('[data-panel="lipid"]')).toHaveAttribute("data-open", "true");
    await expect(page.locator(HB_TILE)).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix2-parameters-1280-cbc-lipid.png`, fullPage: true });
  });

  test("POSITIVE: Expand all opens all panels; Collapse all closes all", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    const cards = page.getByTestId("panel-card");
    const n = await cards.count();
    await page.getByTestId("panels-toggle-all").click(); // Expand all
    await expect(page.locator('[data-testid="panel-card"][data-open="true"]')).toHaveCount(n);
    await page.getByTestId("panels-toggle-all").click(); // Collapse all
    await expect(page.locator('[data-testid="panel-card"][data-open="true"]')).toHaveCount(0);
  });

  test("POSITIVE + EDGE: filter auto-expands matching panels; a 2-panel term opens ≥2; nomatch shows message", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    const filter = page.getByTestId("parameters-filter");

    // Single-panel term auto-expands CBC and shows the match.
    await filter.fill("hemoglobin");
    await expect(page.locator('[data-panel="cbc"]')).toHaveAttribute("data-open", "true");
    await expect(page.locator(HB_TILE)).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix2-parameters-1280-filter.png`, fullPage: true });

    // A term found in several panels auto-expands them all (≥2).
    await filter.fill("cell");
    await expect(page.locator('[data-testid="panel-card"][data-open="true"]').first()).toBeVisible();
    expect(await page.locator('[data-testid="panel-card"][data-open="true"]').count()).toBeGreaterThanOrEqual(2);

    // EDGE: no match → message, no error.
    await filter.fill("zzznotathing");
    await expect(page.getByTestId("parameters-nomatch")).toBeVisible();
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: parameter tile link is unchanged (navigates to /parameters/hemoglobin)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("panel-card-button-cbc").click();
    await page.locator(HB_TILE).click();
    await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);
  });

  test("NEGATIVE: language banner + count line stay above the grid", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("language-availability-banner")).toBeVisible();
    await expect(page.getByText(/tests across/i)).toBeVisible();
  });

  test("EDGE: keyboard — Enter toggles a focused panel card", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    const cbc = page.getByTestId("panel-card-button-cbc");
    await cbc.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-panel="cbc"]')).toHaveAttribute("data-open", "true");
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-panel="cbc"]')).toHaveAttribute("data-open", "false");
  });

  test("EDGE: keyboard — Tab moves focus from one collapsed panel card to the next", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    // All collapsed → the clipped tiles are inert, so Tab from the first card
    // lands on the second card's button (not trapped in hidden content).
    await page.getByTestId("panel-card-button-cbc").focus();
    await page.keyboard.press("Tab");
    const focusedTestId = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? "");
    expect(focusedTestId).toBe("panel-card-button-lipid");
  });
});
