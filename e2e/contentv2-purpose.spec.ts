import { test, expect, type Page } from "@playwright/test";

/**
 * Content V2 — Phase 2: the purpose ("so what?") section renders across panels,
 * confusable-pair cross-links are clickable and navigate, no console errors, no
 * horizontal scroll at 390px.
 */
const SPOT = [
  "serum-iron",
  "transferrin",
  "crp",
  "hs-crp",
  "vitamin-d-25-oh",
  "calcium",
  "tsh",
  "creatinine",
  "hemoglobin",
  "ldl-cholesterol",
];

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
}

for (const width of [390, 1280]) {
  test(`purpose section renders across panels at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const slug of SPOT) {
      const errors = trackErrors(page);
      await page.goto(`/parameters/${slug}`);
      const purpose = page.getByTestId("purpose");
      await expect(purpose, `${slug} purpose`).toBeVisible();
      // The H2 is a real question.
      await expect(purpose.locator("h2")).toContainText(/do in your body\?/i);
      if (width === 390)
        expect(await noHorizontalScroll(page), `${slug} h-scroll`).toBe(true);
      expect(errors, `${slug} console errors`).toEqual([]);
    }
  });
}

test("the CRP → hs-CRP cross-link is clickable and navigates", async ({ page }) => {
  await page.goto("/parameters/crp");
  const cross = page.getByTestId("compared-with");
  await expect(cross).toBeVisible();
  await page.getByTestId("compared-with-link").click();
  await expect(page).toHaveURL(/\/parameters\/hs-crp$/);
  await expect(page.getByTestId("purpose")).toBeVisible();
});

test("an analogy renders where authored (hemoglobin)", async ({ page }) => {
  await page.goto("/parameters/hemoglobin");
  await expect(page.getByTestId("analogy")).toBeVisible();
});
