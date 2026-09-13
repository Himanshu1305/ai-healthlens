import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/night23-regression.spec.ts — public end-to-end sweep of everything NIGHT23
 * shipped on user-facing surfaces:
 *
 *   - homepage trust + positioning strips, the 4-step explainer, and the five
 *     persona tiles that set a SESSION-ONLY context hint and route to /upload;
 *   - the session-only nature of that hint (sessionStorage, cleared on close, no
 *     PII) verified directly in the browser;
 *   - the new coagulation parameter pages (PT/INR/aPTT/D-dimer) render;
 *   - a tumour-marker page is noindex (Group D) — robots meta = noindex;
 *   - the /security DPDP + GDPR compliance block and /why-readmyreport
 *     lab-agnostic positioning render.
 *
 * All public — runs against `npm run dev`. No DB required.
 */

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("homepage: trust strip, 4-step explainer, positioning strip all render", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");

  // Task 33 — compact privacy trust strip with the three statements.
  const trust = page.getByTestId("privacy-trust-strip");
  await trust.scrollIntoViewIfNeeded();
  await expect(trust).toContainText("never stored or sold");
  await expect(trust).toContainText("Not used to train AI");
  await expect(trust).toContainText("DPDP Act 2023 compliant");

  // Task 34 — the explainer is now four steps.
  const steps = page.getByTestId("how-it-works-steps").locator("> li");
  await expect(steps).toHaveCount(4);

  // Task 35 — lab-agnostic + no-test-selling positioning.
  const pos = page.getByTestId("positioning-strip");
  await pos.scrollIntoViewIfNeeded();
  await expect(pos).toContainText(/not tied to one lab/i);
  await expect(pos).toContainText(/do not sell/i);

  expect(errors, errors.join("\n")).toEqual([]);
});

test("persona tile records a session-only, non-identifying hint and routes to /upload", async ({ page }) => {
  await page.goto("/");
  const tiles = page.getByTestId("persona-tiles").getByRole("button");
  await expect(tiles).toHaveCount(5);

  await page.getByTestId("persona-tiles").locator('[data-persona="pregnancy"]').click();
  await expect(page).toHaveURL(/\/upload$/);

  // The hint is in sessionStorage (session-scoped) — not localStorage — and is a
  // fixed enum value, never free text: no PII can be present.
  const session = await page.evaluate(() => window.sessionStorage.getItem("rmr_context"));
  const local = await page.evaluate(() => window.localStorage.getItem("rmr_context"));
  expect(session).toBe("pregnancy");
  expect(local).toBeNull();
});

test("new coagulation parameter pages render (PT / INR / aPTT / D-dimer)", async ({ page }) => {
  for (const slug of ["pt-prothrombin-time", "inr", "aptt", "d-dimer"]) {
    const res = await page.goto(`/parameters/${slug}`);
    expect(res?.status(), slug).toBeLessThan(400);
    await expect(page.locator("h1")).toBeVisible();
  }
});

test("a tumour-marker page is noindex (Group D reviewPending)", async ({ page }) => {
  await page.goto("/parameters/psa");
  const robots = page.locator('meta[name="robots"]');
  await expect(robots).toHaveAttribute("content", /noindex/);
});

test("/security carries the DPDP + GDPR compliance block", async ({ page }) => {
  await page.goto("/security");
  const block = page.getByTestId("security-compliance");
  await block.scrollIntoViewIfNeeded();
  await expect(block).toContainText(/DPDP/);
  await expect(block).toContainText(/GDPR/);
});

test("/why-readmyreport mirrors the lab-agnostic positioning", async ({ page }) => {
  await page.goto("/why-readmyreport");
  const block = page.getByTestId("why-positioning");
  await block.scrollIntoViewIfNeeded();
  await expect(block).toContainText(/not tied to one lab/i);
  await expect(block).toContainText(/do not sell lab tests/i);
});
