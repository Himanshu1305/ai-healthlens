import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/overnight2-font-preload.spec.ts — OVERNIGHT2 Task 18. No "preloaded with link
 * preload was not used" font warning across the pages the founder saw it on, and at
 * most one font is eagerly preloaded (the body font). Console + pageerror listeners
 * bound from step 1.
 */
function trackConsole(page: Page): string[] {
  const msgs: string[] = [];
  page.on("console", (m) => msgs.push(m.text()));
  page.on("pageerror", (e) => msgs.push(`pageerror: ${e.message}`));
  return msgs;
}

for (const path of ["/", "/upload", "/parameters/hemoglobin"]) {
  test(`no font-preload warning on ${path}`, async ({ page }) => {
    const msgs = trackConsole(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => {});
    // Give the browser a moment past the "few seconds" preload window.
    await page.waitForTimeout(1500);

    const fontWarnings = msgs.filter(
      (m) => /preload/i.test(m) && /was not used|not used within/i.test(m) && /font|woff/i.test(m),
    );
    expect(fontWarnings, fontWarnings.join(" | ")).toEqual([]);

    // Only the body font is eagerly preloaded now (the serif opted out).
    const fontPreloads = await page.locator('link[rel="preload"][as="font"]').count();
    expect(fontPreloads).toBeLessThanOrEqual(1);
  });
}
