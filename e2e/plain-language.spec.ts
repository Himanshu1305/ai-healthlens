import { test, expect, type Page } from "@playwright/test";

// Spot-check 10 rewritten parameter pages across different panels (Phase 4).
const PAGES = [
  "hemoglobin", // CBC
  "ldl-cholesterol", // lipid
  "hba1c", // diabetes
  "creatinine", // kidney
  "alt-sgpt", // liver
  "tsh", // thyroid
  "vitamin-d-25-oh", // vitamins
  "sodium", // electrolytes
  "hs-crp", // cardiac
  "urine-protein", // urine
];

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

test.describe("day7 plain-language — rewritten pages render", () => {
  for (const slug of PAGES) {
    for (const width of [390, 1280]) {
      test(`${slug} @ ${width}px: h1 + in-plain-words above the fold, no console errors`, async ({
        page,
      }) => {
        const errors = trackErrors(page);
        await page.setViewportSize({ width, height: 844 });
        await page.goto(`/parameters/${slug}`);
        await expect(page.locator("h1")).toBeVisible();
        const ipw = page.getByTestId("in-plain-words");
        await expect(ipw).toBeVisible();
        // Above the fold on mobile: within the first viewport height.
        const box = await ipw.boundingBox();
        expect(box).not.toBeNull();
        if (width === 390) expect(box!.y).toBeLessThan(844);
        expect(errors).toEqual([]);
      });
    }
  }
});
