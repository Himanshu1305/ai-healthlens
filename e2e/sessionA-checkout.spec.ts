import { test, expect } from "@playwright/test";

/**
 * Session A, Phase 3 — the pricing buttons open the region modal, and the modal
 * validates a missing Indian state before any checkout call. Zero console errors;
 * no horizontal scroll at 390px.
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

test.describe("sessionA checkout region modal", () => {
  for (const vp of VIEWPORTS) {
    test(`buy button opens the region modal and validates a missing state (${vp.name})`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto("/pricing");
      await expect(page.locator("h1")).toHaveCount(1);

      // The Pro buy button opens the region modal.
      await page.getByTestId("buy-pro").click();
      await expect(page.getByTestId("region-modal")).toBeVisible();

      // Default country is India → the state select is required.
      await page.getByTestId("region-country").selectOption("IN");
      await expect(page.getByTestId("region-state")).toBeVisible();

      // Submitting without a state shows a calm validation message (no network).
      await page.getByTestId("region-submit").click();
      await expect(page.getByTestId("region-error")).toBeVisible();

      // Choosing a non-Indian country hides the state field and re-renders price.
      await page.getByTestId("region-country").selectOption("US");
      await expect(page.getByTestId("region-state")).toHaveCount(0);

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("the lifetime button opens the modal (one-time, no cycle toggle)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/pricing");
    await page.getByTestId("buy-lifetime").click();
    await expect(page.getByTestId("region-modal")).toBeVisible();
    // A one-time purchase has no monthly/annual toggle.
    await expect(page.getByTestId("region-cycle")).toHaveCount(0);
  });
});
