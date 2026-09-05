import { test, expect, type Page } from "@playwright/test";

/**
 * FOODS journey — the round trip a real reader makes: land on a nutrient hub,
 * read a cited composition table, follow the conversion link to the matching
 * parameter page, see the prominent food card there, and click back to the hub.
 * Run at both the phone (390) and desktop (1280) viewport, with no console errors
 * and no horizontal scroll at 390px. Also spot-checks that every hub renders.
 */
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

// OVERNIGHT2 Task 2 added nine hubs; the index now lists all 14. Updated from the
// stale 5 (the expected value was outdated, not the product).
const HUBS = [
  "iron-rich-foods",
  "vitamin-b12-rich-foods",
  "vitamin-d-rich-foods",
  "calcium-rich-foods",
  "magnesium-rich-foods",
  "zinc-rich-foods",
  "potassium-rich-foods",
  "fibre-rich-foods",
  "omega-3-rich-foods",
  "protein-rich-foods",
  "folate-rich-foods",
  "vitamin-c-rich-foods",
  "vitamin-a-rich-foods",
  "selenium-rich-foods",
];

for (const width of [390, 1280]) {
  test(`iron hub → hemoglobin → back, round trip at ${width}px`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: 844 });

    // 1. Land on the hub — it renders its table with cited figures.
    await page.goto("/foods/iron-rich-foods");
    await expect(page.getByTestId("hub-opening")).toBeVisible();
    const table = page.getByTestId("composition-table");
    await expect(table).toBeVisible();
    expect(await page.getByTestId("food-row").count()).toBeGreaterThanOrEqual(25);
    // Every figure shows a source (F1) — at least as many source cells as rows.
    expect(await page.getByTestId("food-source").count()).toBeGreaterThanOrEqual(25);
    await expect(page.getByTestId("faq-block")).toBeVisible();
    await expect(page.getByTestId("sources-section")).toBeVisible();
    if (width === 390) expect(await noHorizontalScroll(page)).toBe(true);

    // 2. Follow the conversion link to the parameter page.
    await page.getByTestId("parameter-link").first().click();
    await page.waitForURL("**/parameters/hemoglobin");

    // 3. The prominent food card is there and clearly visible.
    const card = page.getByTestId("parameter-food-card");
    await expect(card).toBeVisible();
    await expect(card).toContainText(/foods that provide iron/i);
    // States composition (what foods CONTAIN), not an instruction to eat them.
    // The imperative-advice ban is enforced at build time by validateHub.
    await expect(card).toContainText(/are among the richest sources/i);
    await expect(card).not.toContainText(/you should eat|eat more iron/i);
    if (width === 390) expect(await noHorizontalScroll(page)).toBe(true);

    // 4. Click back to the hub — the round trip closes.
    await page.getByTestId("parameter-food-hub-link").click();
    await page.waitForURL("**/foods/iron-rich-foods");
    await expect(page.getByTestId("composition-table")).toBeVisible();

    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("every nutrient hub renders with a table and sources", async ({ page }) => {
  for (const slug of HUBS) {
    await page.goto(`/foods/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("composition-table"), slug).toBeVisible();
    await expect(page.getByTestId("sources-section"), slug).toBeVisible();
    expect(await noHorizontalScroll(page), slug).toBe(true);
  }
});

test("the /foods index lists all hubs", async ({ page }) => {
  await page.goto("/foods");
  const links = page.getByTestId("hub-link");
  expect(await links.count()).toBe(HUBS.length);
});
