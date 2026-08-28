import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/synthesis-glossary.spec.ts — Phase 3 glossary page + inline links.
 * Public pages (no auth). Both viewports, zero console errors, no h-scroll.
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

async function assertNoHScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

for (const vp of VIEWPORTS) {
  test(`glossary renders (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const errors = trackErrors(page);
    const res = await page.goto("/glossary");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByTestId("glossary-entries")).toBeVisible();
    await expect(page.getByTestId("glossary-entry-inflammation")).toBeVisible();
    await assertNoHScroll(page);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("a jump-link scrolls to the term anchor", async ({ page }) => {
  await page.goto("/glossary");
  await page.locator('a[href="#serum"]').first().click();
  await expect(page).toHaveURL(/#serum$/);
  await expect(page.getByTestId("glossary-entry-serum")).toBeVisible();
});

test("reachable from the footer nav within two clicks", async ({ page }) => {
  await page.goto("/");
  const link = page.getByTestId("footer-learn").getByRole("link", { name: /glossary/i });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/glossary$/);
});

test("an inline glossary link from a parameter page lands on the right anchor", async ({ page }) => {
  // TSH prose references thyroid / pituitary / hormone — glossary terms.
  await page.goto("/parameters/tsh");
  const link = page.getByTestId("glossary-link").first();
  const count = await page.getByTestId("glossary-link").count();
  expect(count, "expected at least one inline glossary link on /parameters/tsh").toBeGreaterThan(0);
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/glossary#/);
  const anchor = href!.split("#")[1];
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/glossary#${anchor}$`));
  await expect(page.getByTestId(`glossary-entry-${anchor}`)).toBeVisible();
});
