import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/nav-ux-sidebar.spec.ts — NAV_UX Fix 1 (persistent left sidebar).
 *
 * The sidebar's visibility is driven ENTIRELY by the readable `rmr_auth` cookie
 * (client-side UI), so we simulate a signed-in browser by writing that cookie in
 * an init script — it runs after the middleware's Set-Cookie on the response but
 * before the page's own scripts, so useSignedIn reads "signed-in". This exercises
 * the sidebar UI (visibility, drawer, collapse, active state, RTL) without a live
 * Supabase session. Protected destinations are NOT navigated (they would redirect);
 * the sidebar is asserted on the public /parameters page.
 */
const SHOTS = "screenshots/nav-ux";

function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}

async function signIn(page: Page, plan?: string) {
  await page.addInitScript((p) => {
    document.cookie = "rmr_auth=1;path=/";
    if (p) document.cookie = `rmr_plan=${p};path=/`;
  }, plan);
}

test.describe("NAV_UX Fix 1 — persistent left sidebar", () => {
  test("POSITIVE: sidebar visible at 1280×800 when logged in (expanded shot)", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    const bar = page.getByTestId("app-sidebar");
    await expect(bar).toBeVisible();
    expect(await bar.getAttribute("data-collapsed")).toBe("false");
    // ~220px expanded.
    const box = await bar.boundingBox();
    expect(box!.width).toBeGreaterThan(180);
    await page.screenshot({ path: `${SHOTS}/fix1-sidebar-1280-expanded.png`, fullPage: false });
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: Admin item visible when plan=admin", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "admin");
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("nav-admin")).toBeVisible();
  });

  test("POSITIVE: Admin item hidden when plan is not admin", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "free");
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("app-sidebar")).toBeVisible();
    await expect(page.getByTestId("nav-admin")).toHaveCount(0);
  });

  test("POSITIVE: collapsed state shows icons only + persists across reload (collapsed shot)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    const bar = page.getByTestId("app-sidebar");
    await page.getByTestId("sidebar-collapse-toggle").click();
    await expect(bar).toHaveAttribute("data-collapsed", "true");
    // Label text is hidden in the collapsed rail (icon-only).
    await expect(page.getByTestId("app-sidebar").getByText("My Reports")).toHaveCount(0);
    // ~56px collapsed — poll so the 200ms width transition has settled.
    await expect.poll(async () => (await bar.boundingBox())!.width).toBeLessThan(80);
    await page.screenshot({ path: `${SHOTS}/fix1-sidebar-1280-collapsed.png`, fullPage: false });
    // Persistence: reload and it is still collapsed.
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByTestId("app-sidebar")).toHaveAttribute("data-collapsed", "true");
  });

  test("POSITIVE: active page link is visually distinct (data-active on the current route)", async ({ page }) => {
    // SIDEBAR_PRICING Fix 1 moved Parameters out of the desktop rail into the
    // mobile drawer's general nav, so exercise the active-state there (on /parameters
    // the drawer's Parameters row is the current route).
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("sidebar-hamburger").click();
    const active = page.getByTestId("sidebar-drawer").getByTestId("drawer-nav-parameters");
    await expect(active).toHaveAttribute("data-active", "true");
  });

  test("POSITIVE: hidden at 390×844 — hamburger visible; tapping opens the drawer", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    // The persistent rail is desktop-only.
    await expect(page.getByTestId("app-sidebar")).toBeHidden();
    const burger = page.getByTestId("sidebar-hamburger");
    await expect(burger).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix1-mobile-drawer-closed.png`, fullPage: false });
    await burger.click();
    await expect(page.getByTestId("sidebar-drawer")).toBeVisible();
    await expect(page.getByTestId("sidebar-backdrop")).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix1-mobile-drawer-open.png`, fullPage: false });
    // Backdrop closes it — click the far-right region, which the 280px drawer does
    // not cover (its centre sits under the drawer at this width).
    await page.getByTestId("sidebar-backdrop").click({ position: { x: 360, y: 400 } });
    await expect(page.getByTestId("sidebar-drawer")).toHaveCount(0);
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("NEGATIVE: sidebar absent on /share/[token] even when signed in", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/share/not-a-real-token", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("app-sidebar")).toHaveCount(0);
  });

  test("NEGATIVE: sidebar absent when logged out", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("app-sidebar")).toHaveCount(0);
  });

  test("EDGE: sidebar on /ar/parameters — RTL layout not broken (no horizontal overflow)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/ar/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("app-sidebar")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});
