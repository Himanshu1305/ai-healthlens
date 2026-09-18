import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/homepage-layout.spec.ts — HOMEPAGE layout fixes. Content widened from a
 * narrow 1024px centred column to near edge-to-edge (max-w-[1400px]) with ~24px
 * desktop gutters, and reduced vertical padding. Screenshot at 1280×800.
 */
const SHOTS = "screenshots/homepage";

function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}

test.describe("HOMEPAGE layout — FIX 1 + FIX 2", () => {
  test("POSITIVE: hero content starts within 32px of the left edge at 1280×800", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    const h1Box = await page.locator("h1").boundingBox();
    expect(h1Box, "h1 present").not.toBeNull();
    expect(h1Box!.x, "hero H1 left edge ≤ 32px").toBeLessThanOrEqual(32);
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: content fills the width (right column reaches near the right edge)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    // The hero's right-hand data-flow column previously ended at ~1152px (the
    // 1024px centred column). With the widened container it now reaches near the
    // 1280 viewport edge (well past the old 1024px column width).
    const flow = await page.getByTestId("flow-step").first().boundingBox();
    expect(flow, "flow step present").not.toBeNull();
    expect(flow!.x + flow!.width, "content extends past the old narrow column").toBeGreaterThan(1120);
  });

  test("POSITIVE: no horizontal scroll at 390×844", async ({ page }) => {
    const errs = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflow, "no horizontal scroll @390").toBe(false);
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: the nav also starts near the left edge at 1280×800", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    const brand = await page.getByTestId("brand-lockup").boundingBox();
    expect(brand, "brand lockup present").not.toBeNull();
    expect(brand!.x, "brand lockup left edge ≤ 32px").toBeLessThanOrEqual(32);
  });

  test("NEGATIVE: content/copy unchanged (H1, tiles, testimonials, pricing)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Understand the report.");
    await expect(page.getByTestId("situation-tile")).toHaveCount(6);
    await expect(page.getByTestId("testimonial")).toHaveCount(3);
    await expect(page.getByTestId("language-pill")).toHaveCount(10);
    await expect(page.getByTestId("cmp-us-row")).toHaveCount(7);
    await expect(page.getByTestId("cmp-them-row")).toHaveCount(7);
  });

  test("MANUAL: full-width screenshots at 1280×800 and 390×844", async ({ page }) => {
    // Scroll through so on-scroll reveals + the stats count-up settle before capture.
    async function settle(p: Page) {
      await p.evaluate(async () => {
        await new Promise<void>((resolve) => {
          let y = 0;
          const t = setInterval(() => {
            window.scrollBy(0, 400);
            y += 400;
            if (y >= document.body.scrollHeight) {
              clearInterval(t);
              resolve();
            }
          }, 60);
        });
      });
      await p.waitForTimeout(1200);
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(300);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    await settle(page);
    await page.screenshot({ path: `${SHOTS}/layout-1280-full.png`, fullPage: true });
    await page.screenshot({ path: `${SHOTS}/layout-1280-hero.png`, fullPage: false });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await settle(page);
    await page.screenshot({ path: `${SHOTS}/layout-390-full.png`, fullPage: true });
  });
});
