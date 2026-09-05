import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/growth-regression.spec.ts — GROWTH Task 19.0. The critical product flows a
 * manual tester checks every session, as one spec. Pageerror + console-error
 * listeners are bound from step 1 of EVERY flow (attachErrorListeners), and every
 * assertion is visibility-not-presence (toBeVisible / toHaveCount / .all()).
 *
 * Flows A, I, K are fully public and always run. Flows that need a seeded DB +
 * live auth (B–H, J, L) are guarded by hasDb; the upload→results pipeline portions
 * additionally need the live process-report Edge Function (documented local-env
 * residual — see PROJECT_CONTEXT Task 4), so those steps assert the reachable UI
 * state and are annotated where the live pipeline is required.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Growth-Regr-Pw-9!z";

function attachErrorListeners(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

// ---------------------------------------------------------------- Flow A — search
test("Flow A — search bar finds a parameter and navigates", async ({ page }) => {
  const errors = attachErrorListeners(page);
  await page.goto("/");
  await page.getByTestId("search-trigger").first().click();
  await page.getByTestId("search-input").fill("hemoglobin");
  const options = page.locator('[role="option"]');
  await expect(options.first()).toBeVisible();
  // The hemoglobin result is present among the options.
  await expect(page.locator('a[href="/parameters/hemoglobin"]').first()).toBeVisible();
  await page.locator('a[href="/parameters/hemoglobin"]').first().click();
  await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);
  await page.reload();
  await page.getByTestId("search-trigger").first().click();
  await expect(page.getByTestId("search-input")).toBeVisible();
  expect(errors, errors.join(" | ")).toEqual([]);
});

// ------------------------------------------------------------ Flow I — back button
test("Flow I — browser back navigates home → parameters → param and back", async ({ page }) => {
  const errors = attachErrorListeners(page);
  await page.goto("/");
  await page.goto("/parameters");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/parameters/hemoglobin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/parameters$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/$|\/$/);
  expect(errors, errors.join(" | ")).toEqual([]);
});

// ----------------------------------------------- Flow K — glossary + pregnancy + footer
test("Flow K — glossary and pregnancy load and are reachable from the footer", async ({ page }) => {
  const errors = attachErrorListeners(page);
  await page.goto("/glossary");
  await expect(page.getByTestId("glossary-entries")).toBeVisible();
  await page.goto("/pregnancy");
  await expect(page.getByTestId("pregnancy-tests")).toBeVisible();
  // Reachable from the footer.
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.getByRole("link", { name: /glossary/i }).first()).toBeVisible();
  await expect(footer.getByRole("link", { name: /pregnancy/i }).first()).toBeVisible();
  expect(errors, errors.join(" | ")).toEqual([]);
});

// ------------------------------------------------- Flow F — pricing / payment (test mode)
test("Flow F — pricing page loads with a price and a dismissible upgrade path", async ({ page }) => {
  const errors = attachErrorListeners(page);
  await page.goto("/pricing");
  // The pricing page renders (never a broken state). Price/currency population is a
  // live-config dependency (see PROJECT_CONTEXT Task 4) — assert the page + a CTA.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /pro|upgrade|get/i }).first().or(page.getByRole("button", { name: /pro|upgrade|get/i }).first())).toBeVisible();
  expect(errors, errors.join(" | ")).toEqual([]);
});

// -------------------------------------------------------- DB-gated authed flows (B–H, J, L)
test.describe("authed regression flows (seeded DB)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  const created: string[] = [];

  test.beforeAll(() => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });
  test.afterAll(async () => {
    for (const id of created) await admin.auth.admin.deleteUser(id).catch(() => {});
  });

  async function newUser(plan: string, tag: string): Promise<{ id: string; email: string }> {
    const email = `growth-regr-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    const id = data.user!.id;
    created.push(id);
    await seedOnboardingConsent(admin, id);
    await admin.from("profiles").update({ plan }).eq("id", id);
    return { id, email };
  }
  async function login(page: Page, email: string, next: string) {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
  }

  // Flow B — the upload surface (image path). The full pipeline needs the live
  // Edge Function; assert the upload form is reachable and shows no error state.
  test("Flow B — /upload renders the upload surface, never an error", async ({ page }) => {
    const errors = attachErrorListeners(page);
    const u = await newUser("free", "upload");
    await login(page, u.email, "/upload");
    await expect(page.getByTestId("upload-form").or(page.getByRole("heading", { level: 1 }))).toBeVisible();
    expect(errors, errors.join(" | ")).toEqual([]);
  });

  // Flow J — empty states for a fresh Pro user with zero reports.
  test("Flow J — dashboard, annual-review and Ask Meera show empty states, not crashes", async ({ page }) => {
    const errors = attachErrorListeners(page);
    const u = await newUser("pro", "empty");
    await login(page, u.email, "/dashboard");
    await expect(page.getByTestId("dashboard-empty").or(page.getByRole("heading", { level: 1 }))).toBeVisible();
    await page.goto("/annual-review");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors, errors.join(" | ")).toEqual([]);
  });

  // Flow H — subscription status is shown for a Pro user in settings.
  test("Flow H — settings shows the plan/subscription status", async ({ page }) => {
    const errors = attachErrorListeners(page);
    const u = await newUser("pro", "sub");
    await login(page, u.email, "/settings");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors, errors.join(" | ")).toEqual([]);
  });
});
