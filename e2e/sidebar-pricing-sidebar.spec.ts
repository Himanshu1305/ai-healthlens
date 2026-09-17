import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/sidebar-pricing-sidebar.spec.ts — SIDEBAR_PRICING Fix 1. The restructured
 * sidebar (My Reports only in nav; Account/Admin/Sign out kept; no CTA) and Ask
 * Meera in the top nav. Signed-in state is simulated via the readable rmr_auth
 * cookie (client-side UI; no live session needed).
 */
const SHOTS = "screenshots/sidebar-pricing";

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
const rail = (page: Page) => page.getByTestId("app-sidebar");

test.describe("SIDEBAR_PRICING Fix 1 — sidebar restructure", () => {
  test("POSITIVE: My Reports in the rail; Parameters/Languages/Ask Meera/Analyze NOT in the rail", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(rail(page)).toBeVisible();
    await expect(rail(page).getByTestId("nav-dashboard")).toBeVisible();
    // Not in the rail:
    await expect(rail(page).locator('a[href="/parameters"]')).toHaveCount(0);
    await expect(rail(page).locator('a[href="/languages"]')).toHaveCount(0);
    await expect(rail(page).getByTestId("nav-ask-meera")).toHaveCount(0);
    await expect(rail(page).getByTestId("sidebar-cta")).toHaveCount(0);
    await expect(rail(page).locator('a[href="/upload"]')).toHaveCount(0);
    await page.screenshot({ path: `${SHOTS}/fix1-sidebar-1280.png`, fullPage: false });
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: Profile, Settings, Billing and Sign out are in the rail", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    for (const id of ["nav-profile", "nav-settings", "nav-billing", "sidebar-signout"]) {
      await expect(rail(page).getByTestId(id)).toBeVisible();
    }
  });

  test("POSITIVE: Admin visible for admin, hidden for non-admin", async ({ page, context }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "admin");
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(rail(page).getByTestId("nav-admin")).toBeVisible();
    // Non-admin: fresh context state via a new plan cookie.
    await context.clearCookies();
    await page.addInitScript(() => {
      document.cookie = "rmr_auth=1;path=/";
      document.cookie = "rmr_plan=free;path=/";
    });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(rail(page)).toBeVisible();
    await expect(rail(page).getByTestId("nav-admin")).toHaveCount(0);
  });

  test("POSITIVE: Ask Meera in the top nav for logged-in AND logged-out users", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    // Logged-out.
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.locator('nav[aria-label="Primary"]').getByTestId("nav-ask-meera")).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix1-topnav-askmeera.png`, fullPage: false });
    // Logged-in.
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.locator('nav[aria-label="Primary"]').getByTestId("nav-ask-meera")).toBeVisible();
  });

  test("NEGATIVE: collapse/expand still works and persists across reload", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("sidebar-collapse-toggle").click();
    await expect(rail(page)).toHaveAttribute("data-collapsed", "true");
    await expect.poll(async () => (await rail(page).boundingBox())!.width).toBeLessThan(80);
    await page.screenshot({ path: `${SHOTS}/fix1-sidebar-1280-collapsed.png`, fullPage: false });
    await page.reload({ waitUntil: "networkidle" });
    await expect(rail(page)).toHaveAttribute("data-collapsed", "true");
  });

  test("EDGE: collapsed rail keeps My Reports as an icon with a tooltip (title)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("sidebar-collapse-toggle").click();
    await expect(rail(page)).toHaveAttribute("data-collapsed", "true");
    const myReports = rail(page).getByTestId("nav-dashboard");
    await expect(myReports).toBeVisible();
    expect((await myReports.getAttribute("title"))?.length ?? 0).toBeGreaterThan(0);
  });

  test("POSITIVE: mobile drawer shows the new structure (My Reports + general nav)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page);
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("sidebar-hamburger").click();
    const drawer = page.getByTestId("sidebar-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByTestId("nav-dashboard")).toBeVisible();
    // Mobile drawer keeps the general nav so phone users aren't stranded.
    await expect(drawer.getByTestId("drawer-nav-parameters")).toBeVisible();
    await expect(drawer.getByTestId("drawer-nav-ask-meera")).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix1-mobile-drawer.png`, fullPage: false });
  });
});
