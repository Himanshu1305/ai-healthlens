import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

test.describe("protected routes redirect when unauthenticated", () => {
  for (const path of ["/dashboard", "/family", "/settings", "/settings/billing"]) {
    test(`${path} → /login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }
});

test.describe("authenticated app pages", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  const PASSWORD = "App-E2E-Pw-9!x";
  let admin: SupabaseClient;
  let uid = "";
  let email = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `p5-app-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
  });

  test.afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  test("empty dashboard + billing badge after sign-in", async ({ page }) => {
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("dashboard-empty")).toBeVisible();

    await page.goto("/settings/billing");
    await expect(page.getByTestId("current-plan")).toContainText("free");
  });
});
