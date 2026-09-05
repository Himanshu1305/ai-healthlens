import { test, expect } from "@playwright/test";

/**
 * e2e/growth-hindi.spec.ts — GROWTH Tasks 6-7. Every published Hindi parameter page
 * renders a Devanagari H1 and a visible link to its English counterpart, and stays
 * clean across a reload. Pageerror + console-error listeners bound from step 1.
 * The slug list mirrors the published set (haemoglobin for Task 6; the four more
 * for Task 7) — kept here explicitly so the journey is legible.
 */
const HI_SLUGS = ["hemoglobin", "vitamin-d", "hba1c", "tsh", "lipid-profile"];
const DEVANAGARI = /[ऀ-ॿ]/;

test("every Hindi page: Devanagari H1 + English-version link, clean on reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));

  for (const slug of HI_SLUGS) {
    const res = await page.goto(`/hi/parameters/${slug}`);
    // Task 7 pages may not be published yet in a Task-6-only build — skip a 404.
    if (res && res.status() === 404) continue;

    const h1 = page.getByTestId("hi-h1");
    await expect(h1, slug).toBeVisible();
    expect(DEVANAGARI.test((await h1.textContent()) ?? ""), `${slug} devanagari`).toBe(true);

    await expect(page.getByTestId("hi-english-link"), slug).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("hi-h1"), `${slug} after reload`).toBeVisible();
  }
  expect(errors, errors.join(" | ")).toEqual([]);
});

test("journey: haemoglobin Hindi page → English version → back", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/hi/parameters/hemoglobin");
  await expect(page.getByTestId("hi-h1")).toBeVisible();
  await expect(page.getByTestId("hi-foods")).toBeVisible();

  await page.getByTestId("hi-english-link").getByRole("link").click();
  await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);

  await page.goBack();
  await expect(page.getByTestId("hi-h1")).toBeVisible();
  expect(errors, errors.join(" | ")).toEqual([]);
});
