/**
 * e2e/redesign-valueline.spec.ts — PHASE 1. Each ValueLine state is VISIBLE (not
 * merely attached) at 390×844 AND 1280×800, the status text is readable, there is
 * no horizontal scroll at 390px, and zero console errors. No DB needed — the
 * harness page renders every state statically.
 */
import { test, expect, type Page } from "@playwright/test";

const STATES = ["in-range", "below", "above", "critical", "no-range", "one-sided-high", "far-outside"];

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test(`${vp.name}: every ValueLine state is visible with readable status`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/dev/value-line");

    for (const key of STATES) {
      const block = page.getByTestId(`vl-${key}`);
      await expect(block).toBeVisible();
      // The number line (or the honest no-range note) is visible in each.
      await expect(block.getByTestId("value-line")).toBeVisible();
    }

    // Status labels are readable (colour + icon + TEXT, never colour alone).
    await expect(page.getByTestId("vl-critical")).toContainText(/urgent/i);
    await expect(page.getByTestId("vl-below")).toContainText(/slightly outside/i);
    await expect(page.getByTestId("vl-no-range")).toContainText(/did not print/i);

    if (vp.width === 390) expect(await noHorizontalScroll(page)).toBe(true);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}
