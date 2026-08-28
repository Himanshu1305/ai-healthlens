import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/synthesis-compare.spec.ts — Phase 5 free-vs-paid comparison page.
 * Public page. Both viewports, real table, reachable from nav, no h-scroll.
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

for (const vp of VIEWPORTS) {
  test(`compare page renders a real table (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const errors = trackErrors(page);
    const res = await page.goto("/compare");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    // A real <table>, not a CSS-grid fake.
    const table = page.getByTestId("compare-table");
    await expect(table).toBeVisible();
    expect(await table.evaluate((el) => el.tagName)).toBe("TABLE");
    await expect(table.locator("th", { hasText: "Feature" })).toBeVisible();
    await expect(table.locator('th[scope="row"]').first()).toBeVisible();
    // Safety row is Always on both plans.
    await expect(page.getByTestId("compare-principle")).toBeVisible();

    // The table scrolls within its container without the page scrolling sideways.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("reachable by clicking from the footer nav", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("contentinfo").getByRole("link", { name: /compare free vs pro/i });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/compare$/);
});

test("reachable from the pricing page", async ({ page }) => {
  await page.goto("/pricing");
  await page.getByTestId("compare-page-link").click();
  await expect(page).toHaveURL(/\/compare$/);
});

test("a non-India visitor sees no INR in the price block", async ({ page }) => {
  // The visitor's currency is resolved client-side; the default sandbox locale is
  // not India, so INR must not be the visible currency.
  await page.goto("/compare");
  await page.waitForTimeout(500);
  const inrVisible = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll("body *")).filter(
      (e) => e.children.length === 0 && /₹/.test(e.textContent ?? ""),
    );
    return els.some((e) => (e as HTMLElement).offsetParent !== null);
  });
  expect(inrVisible).toBe(false);
});
