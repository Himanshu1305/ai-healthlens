import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/sidebar-pricing-meera.spec.ts — SIDEBAR_PRICING Fix 2. Ask Meera in the top
 * nav + the state-aware /meera access nudge (logged-out sign-up prompt, free
 * upgrade callout, Pro direct entry). Visitor state is simulated with the readable
 * rmr_auth / rmr_plan cookies (client-side UI; no live session needed).
 */
function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}
async function signIn(page: Page, plan: string) {
  await page.addInitScript((p) => {
    document.cookie = "rmr_auth=1;path=/";
    document.cookie = `rmr_plan=${p};path=/`;
  }, plan);
}

test.describe("SIDEBAR_PRICING Fix 2 — Ask Meera in the top nav", () => {
  test("POSITIVE: visible in the desktop top nav at 1280×800", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.locator('nav[aria-label="Primary"]').getByTestId("nav-ask-meera")).toBeVisible();
  });

  test("POSITIVE: reachable in the mobile menu at 390×844 (logged-out)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await page.getByTestId("nav-hamburger").click();
    await expect(page.getByTestId("mobile-nav-ask-meera")).toBeVisible();
  });

  test("NEGATIVE: Ask Meera is not duplicated (top nav yes, desktop sidebar rail no)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "free");
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("app-sidebar")).toBeVisible();
    // Exactly one Ask Meera link overall on the desktop view (the top-nav one); the
    // rail has none.
    await expect(page.getByTestId("app-sidebar").getByTestId("nav-ask-meera")).toHaveCount(0);
    await expect(page.getByTestId("nav-ask-meera")).toHaveCount(1);
  });
});

test.describe("SIDEBAR_PRICING Fix 2 — /meera access nudge by state", () => {
  test("POSITIVE: logged-out sees the sign-up prompt (and the static upsell)", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/meera", { waitUntil: "networkidle" });
    await expect(page.getByTestId("meera-signup-prompt")).toBeVisible();
    await expect(page.getByTestId("meera-signup-cta")).toHaveAttribute("href", "/signup");
    await expect(page.getByTestId("meera-upsell")).toBeVisible();
    await expect(page.getByTestId("meera-pro-direct")).toHaveCount(0);
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: free user sees the upgrade nudge (upsell → /pricing), no sign-up/direct", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "free");
    await page.goto("/meera", { waitUntil: "networkidle" });
    await expect(page.getByTestId("meera-upsell")).toBeVisible();
    await expect(page.getByTestId("meera-upsell-cta")).toHaveAttribute("href", "/pricing");
    await expect(page.getByTestId("meera-signup-prompt")).toHaveCount(0);
    await expect(page.getByTestId("meera-pro-direct")).toHaveCount(0);
  });

  test("POSITIVE: Pro user sees direct entry, no upgrade nudge", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "pro");
    await page.goto("/meera", { waitUntil: "networkidle" });
    await expect(page.getByTestId("meera-pro-direct")).toBeVisible();
    await expect(page.getByTestId("meera-direct-cta")).toHaveAttribute("href", "/upload");
    await expect(page.getByTestId("meera-upsell")).toHaveCount(0);
    await expect(page.getByTestId("meera-signup-prompt")).toHaveCount(0);
  });

  test("EDGE: /meera renders correctly at 390×844 in the free state (no overflow)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, "free");
    await page.goto("/meera", { waitUntil: "networkidle" });
    await expect(page.getByTestId("meera-upsell")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow).toBe(false);
  });
});
