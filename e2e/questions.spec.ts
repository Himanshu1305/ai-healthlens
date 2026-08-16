import { test, expect, type Page } from "@playwright/test";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

test.describe("day7 grouped doctor questions — parameter page", () => {
  test("first group visible; later groups collapsed on mobile, expand on click", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto("/parameters/hemoglobin");

    const section = page.getByTestId("doctor-questions");
    await expect(section).toBeVisible();
    await expect(section).toContainText("About this result"); // first group heading
    // First group's questions are visible without expanding.
    await expect(section.getByRole("listitem").first()).toBeVisible();

    // A later group is an accordion: present in DOM but collapsed on mobile.
    const later = page.getByTestId("qgroup-what_to_do_next");
    const body = later.locator("[data-disclosure-body]");
    await expect(body).toBeAttached();
    await expect(body).toBeHidden();
    await later.getByRole("button").click();
    await expect(body).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("desktop shows all groups expanded", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/parameters/hba1c");
    const later = page.getByTestId("qgroup-about_retesting");
    await expect(later.locator("[data-disclosure-body]")).toBeVisible();
  });

  test("reachable by clicking from the homepage nav", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByRole("link", { name: /^Parameters$/ }).first().click();
    await expect(page).toHaveURL(/\/parameters/);
    await page.getByRole("link", { name: /Hemoglobin/i }).first().click();
    await expect(page.getByTestId("doctor-questions")).toBeVisible();
  });
});

test.describe("day7 grouped doctor questions — panel + pregnancy", () => {
  test("panel pillar renders grouped questions", async ({ page }) => {
    await page.goto("/parameters/panels/lipid");
    await expect(page.getByTestId("doctor-questions")).toBeVisible();
    await expect(page.getByTestId("doctor-questions")).toContainText("About this result");
  });

  test("pregnancy test renders obstetrician question groups", async ({ page }) => {
    await page.goto("/pregnancy/hemoglobin");
    const section = page.getByTestId("doctor-questions");
    await expect(section).toBeVisible();
    await expect(section).toContainText(/obstetrician/i);
  });
});
