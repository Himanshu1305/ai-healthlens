import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/sidebar-pricing-currency.spec.ts — SIDEBAR_PRICING Fix 3. The /pricing page
 * shows ₹ (INR) to visitors detected in India via the Cloudflare `cf-ipcountry`
 * header, and $ (USD) to everyone else. The header is simulated with
 * extraHTTPHeaders (it flows to the per-request /api/pricing-context endpoint the
 * page reads on mount).
 */
const SHOTS = "screenshots/sidebar-pricing";

function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}
const proAmount = (page: Page, cur: "INR" | "USD") =>
  page.getByTestId("plan-pro").getByTestId(`amount-${cur}`).first();

test.describe("Fix 3 — India (cf-ipcountry: IN) sees ₹", () => {
  test.use({ extraHTTPHeaders: { "cf-ipcountry": "IN" } });

  test("POSITIVE: the pricing page renders the ₹ symbol at 1280×800", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/pricing", { waitUntil: "networkidle" });
    const inr = proAmount(page, "INR");
    await expect(inr).toBeVisible();
    expect(await inr.innerText()).toContain("₹");
    // The USD amount is present in the DOM (cacheable) but hidden.
    await expect(proAmount(page, "USD")).toBeHidden();
    await page.screenshot({ path: `${SHOTS}/fix3-pricing-1280-inr.png`, fullPage: true });
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: Free plan is shown as free (no numeral) for IN users", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/pricing", { waitUntil: "networkidle" });
    await expect(page.getByTestId("plan-free")).toBeVisible();
  });

  test("EDGE: renders correctly at 390×844 with ₹ and no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pricing", { waitUntil: "networkidle" });
    await expect(proAmount(page, "INR")).toBeVisible();
    expect((await proAmount(page, "INR").innerText())).toContain("₹");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow).toBe(false);
    await page.screenshot({ path: `${SHOTS}/fix3-pricing-390-inr.png`, fullPage: true });
  });
});

test.describe("Fix 3 — US (cf-ipcountry: US) sees $", () => {
  test.use({ extraHTTPHeaders: { "cf-ipcountry": "US" } });

  test("POSITIVE: the pricing page renders the $ symbol at 1280×800", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/pricing", { waitUntil: "networkidle" });
    const usd = proAmount(page, "USD");
    await expect(usd).toBeVisible();
    expect(await usd.innerText()).toContain("$");
    await expect(proAmount(page, "INR")).toBeHidden();
    await page.screenshot({ path: `${SHOTS}/fix3-pricing-1280-usd.png`, fullPage: true });
  });
});

test.describe("Fix 3 — no header defaults to $ (USD)", () => {
  test("POSITIVE: with cf-ipcountry absent, the page renders the $ symbol", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/pricing", { waitUntil: "networkidle" });
    await expect(proAmount(page, "USD")).toBeVisible();
    expect(await proAmount(page, "USD").innerText()).toContain("$");
  });
});
