import { test, expect } from "@playwright/test";

/**
 * e2e/growth-understand.spec.ts — GROWTH Tasks 8-16. The /understand cluster.
 * Journey (pageerror listener from step 1): from /parameters/hemoglobin click the
 * "Understanding your … results" cross-link → landing H1 + CTA + FAQ visible →
 * click back to the parameter page → back → reload → zero pageerrors. Also asserts
 * the CBC landing set renders and a condition page groups its members.
 */
test("journey: parameter page → understand landing → parameter page, clean", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  await page.goto("/parameters/hemoglobin");
  await page.getByTestId("understand-crosslink").getByRole("link").click();
  await expect(page).toHaveURL(/\/understand\/hemoglobin$/);

  await expect(page.getByTestId("understand-h1")).toBeVisible();
  await expect(page.getByTestId("understand-upload-cta")).toBeVisible();
  await expect(page.getByTestId("understand-faq")).toBeVisible();
  await expect(page.getByTestId("understand-range-india")).toBeVisible();

  // Link back to the full parameter reference page.
  await page.getByRole("link", { name: /Hemoglobin reference ranges/i }).click();
  await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);

  await page.goBack();
  await page.reload();
  await expect(page.getByTestId("understand-h1")).toBeVisible();
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});

test("CBC landing pages render with H1, CTA and FAQ", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  for (const slug of ["hemoglobin", "wbc", "platelets", "hematocrit", "rbc"]) {
    const res = await page.goto(`/understand/${slug}`);
    if (res && res.status() === 404) continue; // not in this task's slice yet
    await expect(page.getByTestId("understand-h1"), slug).toBeVisible();
    await expect(page.getByTestId("understand-upload-cta"), slug).toBeVisible();
    await expect(page.getByTestId("understand-faq"), slug).toBeVisible();
  }
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});

test("a condition page groups member tests + a food hub (when published)", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  const res = await page.goto("/understand/diabetes-tests");
  if (res && res.status() === 404) {
    test.skip(true, "condition pages ship in Task 13");
    return;
  }
  await expect(page.getByTestId("understand-group")).toBeVisible();
  expect((await page.getByTestId("understand-member").all()).length).toBeGreaterThanOrEqual(3);
  await expect(page.getByTestId("understand-food-hub").first()).toBeVisible();
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});
