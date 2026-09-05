import { test, expect } from "@playwright/test";

// Mobile viewport (390×844) is the default from playwright.config.ts.

const PUBLIC_PAGES = [
  "/",
  "/pricing",
  "/security",
  "/legal/privacy",
  "/legal/terms",
  "/legal/disclaimer",
  "/legal/cookies",
  "/legal/refunds",
];

const DISCLAIMER_PAGES = [
  "/",
  "/pricing",
  "/legal/privacy",
  "/legal/terms",
  "/legal/disclaimer",
  "/legal/cookies",
  "/legal/refunds",
];

// OVERNIGHT2 Task 16a: the first line asserted the removed "encrypted vault" claim
// (RANGES deleted that feature). Updated to a stable substring of the current honest
// trust-strip copy — the expected value was stale, so this is a correction.
const TRUST_LINES = [
  "Your original report is deleted within seconds",
  "Your name never reaches the AI.",
  "No ads in the app. Your data is never sold.",
];

for (const path of PUBLIC_PAGES) {
  test(`renders 200 with an h1: ${path}`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  });
}

for (const path of DISCLAIMER_PAGES) {
  test(`medical disclaimer present: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(
      page.locator('[data-testid="medical-disclaimer"]').first(),
    ).toBeVisible();
  });
}

test("landing shows the three trust-strip lines", async ({ page }) => {
  await page.goto("/");
  for (const line of TRUST_LINES) {
    await expect(page.getByText(line, { exact: false }).first()).toBeVisible();
  }
});

test("landing uses no critical-red token", async ({ page }) => {
  await page.goto("/");
  const count = await page.locator('[class*="status-critical"]').count();
  expect(count).toBe(0);
});

test("pricing shows all three plans", async ({ page }) => {
  await page.goto("/pricing");
  // Session B pricing: Free, Pro, and the Founding lifetime offer.
  for (const name of ["Free", "Pro", "Founding lifetime"]) {
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
});

test.describe("desktop spot-check", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("landing renders on desktop", async ({ page }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  });
});
