import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/homepage-full-width.spec.ts — HOMEPAGE_FULL_WIDTH. The homepage sections
 * (trust strip, stats bar, situations, testimonials, languages, comparison,
 * pricing, bottom CTA) span the full viewport width; the hero keeps its 1400px
 * cap with 24px gutters. CSS/layout only — content unchanged.
 */
function errors(page: Page): string[] {
  const out: string[] = [];
  page.on("pageerror", (e) => out.push(e.message));
  return out;
}

const fullWidth = async (page: Page, testId: string, vw: number) => {
  const box = await page.getByTestId(testId).boundingBox();
  expect(box, testId).not.toBeNull();
  expect(Math.round(box!.x), `${testId} left edge`).toBe(0);
  expect(Math.round(box!.width), `${testId} width`).toBe(vw);
};

test("POSITIVE: hero headline starts within 32px of the left edge at 1280×800", async ({ page }) => {
  const errs = errors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  const h1 = await page.locator("h1").boundingBox();
  expect(h1!.x).toBeLessThanOrEqual(32);
  await page.screenshot({ path: "screenshots/homepage-full-width/hero-1280.png", fullPage: false });
  expect(errs, errs.join("\n")).toHaveLength(0);
});

for (const vw of [1280, 1920]) {
  test(`POSITIVE: trust strip + stats bar (and their content) span the full viewport at ${vw}px`, async ({ page }) => {
    const errs = errors(page);
    await page.setViewportSize({ width: vw, height: 900 });
    await page.goto("/");
    await expect(page.getByTestId("privacy-trust-strip")).toBeVisible();
    await expect(page.getByTestId("stats-bar")).toBeVisible();
    await fullWidth(page, "privacy-trust-strip", vw);
    await fullWidth(page, "stats-bar", vw);
    // The stats grid itself is no longer capped at 1400px.
    const inner = await page.locator('[data-testid="stats-bar"] > div').boundingBox();
    expect(Math.round(inner!.width)).toBe(vw);
    for (const id of ["pricing-teaser", "bottom-cta", "situation-section", "languages-strip"]) await fullWidth(page, id, vw);
    // Section text reaches the 24px gutter even on wide screens (was 260px at 1920).
    const trustText = await page.getByTestId("privacy-trust-strip").locator("> *").first().boundingBox();
    expect(trustText!.x).toBeLessThanOrEqual(32);
    await page.getByTestId("stats-bar").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `screenshots/homepage-full-width/stats-${vw}.png`, fullPage: false });
    expect(errs, errs.join("\n")).toHaveLength(0);
  });
}

test("POSITIVE: no horizontal scroll at 390×844", async ({ page }) => {
  const errs = errors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  await page.screenshot({ path: "screenshots/homepage-full-width/home-390.png", fullPage: false });
  expect(errs, errs.join("\n")).toHaveLength(0);
});

test("NEGATIVE: no content changed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Understand the report.");
  await expect(page.getByTestId("situation-tile")).toHaveCount(6);
  await expect(page.getByTestId("testimonial")).toHaveCount(3);
  await expect(page.getByTestId("language-pill")).toHaveCount(10);
  await expect(page.getByTestId("cmp-us-row")).toHaveCount(7);
  await expect(page.getByTestId("stat")).toHaveCount(4);
  await expect(page.getByTestId("hero-cta")).toBeVisible();
  await expect(page.getByTestId("bottom-cta-button")).toBeVisible();
});
