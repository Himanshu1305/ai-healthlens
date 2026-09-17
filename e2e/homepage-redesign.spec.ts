import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/homepage-redesign.spec.ts — HOMEPAGE_REDESIGN runtime + both viewports.
 * pageerror listener from step 1; toBeVisible() not DOM presence.
 */
const SHOTS = "screenshots/homepage";

function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}

/** Scroll through the whole page so every on-scroll reveal + the stats count-up
 *  fire (they run once), then return to top — so a full-page screenshot shows the
 *  settled state rather than pre-reveal opacity-0 sections. */
async function settleReveals(page: Page) {
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      let y = 0;
      const step = 400;
      const timer = setInterval(() => {
        window.scrollBy(0, step);
        y += step;
        if (y >= document.body.scrollHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 60);
    });
  });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
}

test.describe("HOMEPAGE_REDESIGN", () => {
  test("POSITIVE: renders at / with the redesigned H1 and hero CTA → /upload", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Understand the report.");
    await expect(h1).toContainText("Not just the numbers.");
    await expect(page.getByTestId("hero-cta")).toHaveAttribute("href", "/upload");
    // old headline gone from the VISIBLE copy (the i18n messages blob in the HTML
    // still carries the retained en.landing key; check rendered text, not raw HTML).
    expect((await page.locator("body").innerText()).toLowerCase()).not.toContain("medical degree");
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: all 6 situation tiles, 3 testimonials, 10 language pills render", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByTestId("situation-tile")).toHaveCount(6);
    await expect(page.getByTestId("testimonial")).toHaveCount(3);
    await expect(page.getByTestId("language-pill")).toHaveCount(10);
    // English pill is the active (green) one and links to /parameters.
    const en = page.getByTestId("language-pill").filter({ hasText: "English" });
    await expect(en).toHaveAttribute("data-active", "true");
    await expect(en).toHaveAttribute("href", "/parameters");
    // Hindi pill links to /hi/parameters.
    await expect(page.locator('[data-testid="language-pill"][href="/hi/parameters"]')).toBeVisible();
  });

  test("POSITIVE: comparison has 7 rows each side; pricing teaser shows 3 plans", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByTestId("cmp-us-row")).toHaveCount(7);
    await expect(page.getByTestId("cmp-them-row")).toHaveCount(7);
    // The reused PricingPlans renders exactly three plan CARDS (free / pro / founding).
    const teaser = page.getByTestId("pricing-teaser");
    for (const id of ["plan-free", "plan-pro", "plan-founding"]) {
      await expect(teaser.getByTestId(id)).toBeVisible();
    }
  });

  test("POSITIVE: metadata title contains 'Understand the report'", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(await page.title()).toContain("Understand the report");
  });

  test("POSITIVE: stats bar counts up to its targets on scroll", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByTestId("stats-bar").scrollIntoViewIfNeeded();
    // After the 1200ms count-up, the first stat reads "180+".
    await expect(page.getByTestId("stat-value").first()).toHaveText("180+", { timeout: 5000 });
    // "Any" stays static.
    await expect(page.getByTestId("stat-value").last()).toHaveText("Any");
  });

  test("EDGE: 1280×800 — no horizontal scroll; full-page screenshot", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow, "no horizontal scroll @1280").toBe(false);
    await page.screenshot({ path: `${SHOTS}/home-1280-hero.png`, fullPage: false });
    await settleReveals(page);
    await page.screenshot({ path: `${SHOTS}/home-1280-full.png`, fullPage: true });
  });

  test("EDGE: 390×844 — no horizontal scroll; full-page screenshot", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Understand the report.");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow, "no horizontal scroll @390").toBe(false);
    await page.screenshot({ path: `${SHOTS}/home-390-hero.png`, fullPage: false });
    await settleReveals(page);
    await page.screenshot({ path: `${SHOTS}/home-390-full.png`, fullPage: true });
    expect(errs, errs.join("\n")).toHaveLength(0);
  });
});
