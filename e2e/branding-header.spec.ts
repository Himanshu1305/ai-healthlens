import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 1 (branding) Playwright — the header mark is visible, the wordmark is
 * visible LIVE text, the lockup navigates to /, no horizontal scroll at 390px,
 * and zero console/page errors, at both a phone and a desktop viewport.
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
}

for (const vp of VIEWPORTS) {
  test.describe(`branding header @ ${vp.name} (${vp.width}px)`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("mark is visible, wordmark is visible live text, lockup → /", async ({
      page,
    }) => {
      const errors = trackErrors(page);
      await page.goto("/pricing"); // start off-home so the / click is a real nav
      const lockup = page.getByTestId("brand-lockup");
      await expect(lockup).toBeVisible();

      // The mark image (decorative) is present and rendered.
      const mark = lockup.locator('img[src="/logo.svg"]');
      await expect(mark).toBeVisible();

      // The wordmark is LIVE text — assert the exact string is visible.
      await expect(lockup).toContainText("ReadMyReport");

      // Clicking the lockup navigates home.
      await lockup.click();
      await expect(page).toHaveURL(/\/$/);

      if (vp.name === "mobile") {
        expect(await noHorizontalScroll(page), "no h-scroll at 390px").toBe(true);
      }
      expect(errors, "console/page errors").toEqual([]);
    });

    test("the mark image resolves (its natural size is > 0)", async ({ page }) => {
      await page.goto("/");
      const mark = page.getByTestId("brand-lockup").locator('img[src="/logo.svg"]');
      await expect(mark).toBeVisible();
      const ok = await mark.evaluate(
        (el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0,
      );
      expect(ok, "logo.svg loaded with non-zero natural width").toBe(true);
    });
  });
}

test.describe("branding header @ 320px degrades gracefully", () => {
  test.use({ viewport: { width: 320, height: 720 } });
  test("no horizontal scroll and the lockup stays visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("brand-lockup")).toBeVisible();
    expect(await noHorizontalScroll(page), "no h-scroll at 320px").toBe(true);
  });
});
