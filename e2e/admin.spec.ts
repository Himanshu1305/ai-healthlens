import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "Admin-E2E-Pw-9!x";

test.describe("admin access control", () => {
  test("unauthenticated /admin/dictionary → redirected to login", async ({ page }) => {
    await page.goto("/admin/dictionary");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("admin (authenticated)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let adminUid = "";
  let userUid = "";
  let adminEmail = "";
  let userEmail = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    adminEmail = `admin-${stamp}@example.com`;
    userEmail = `user-${stamp}@example.com`;
    const a = await admin.auth.admin.createUser({ email: adminEmail, password: PASSWORD, email_confirm: true });
    if (a.error) throw a.error;
    adminUid = a.data.user!.id;
    await seedOnboardingConsent(admin, adminUid);
    const u = await admin.auth.admin.createUser({ email: userEmail, password: PASSWORD, email_confirm: true });
    if (u.error) throw u.error;
    userUid = u.data.user!.id;
    await seedOnboardingConsent(admin, userUid);
    // Promote the admin user (service role bypasses the plan guard trigger).
    await admin.from("profiles").update({ plan: "admin" }).eq("id", adminUid);
  });

  test.afterAll(async () => {
    if (adminUid) await admin.auth.admin.deleteUser(adminUid);
    if (userUid) await admin.auth.admin.deleteUser(userUid);
  });

  async function signIn(page: import("@playwright/test").Page, email: string, next: string) {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
  }

  test("admin session → dictionary renders; the removed /admin/ranges 404s", async ({ page }) => {
    await signIn(page, adminEmail, "/admin/dictionary");
    await expect(page).toHaveURL(/\/admin\/dictionary/);
    await expect(page.getByTestId("admin-dictionary")).toBeVisible();
    // FIXES5 Phase 3: /admin/ranges was removed (the reference_ranges table is
    // intentionally empty). The old URL degrades to a 404, not a crash.
    const resp = await page.goto("/admin/ranges");
    expect(resp?.status()).toBe(404);
    // The nav no longer lists it.
    await page.goto("/admin/dictionary");
    await expect(page.getByTestId("admin-nav").getByRole("link", { name: /ranges/i })).toHaveCount(0);
  });

  test("non-admin session → redirected to /dashboard (no 403 view — admin area is unlisted)", async ({ page }) => {
    // infra1: the gate now redirects rather than showing a 403 view, so a
    // non-admin is never told the admin area exists.
    await signIn(page, userEmail, "/admin/dictionary");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("admin-dictionary")).toHaveCount(0);
  });
});
