import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * e2e/bugfix-session.spec.ts — proves the session-persistence fix (BUG 1).
 *
 * This is THE test the bug-fix session must pass: a signed-in user stays signed
 * in across navigation between pages and across a full reload. It uses a REAL
 * Supabase test user (not a mocked client) so the cookie round-trip is genuine.
 *
 * The apex↔www cross-hostname guarantee cannot be exercised on a single-host
 * localhost server; it is proven by the cookie-scope unit test
 * (tests/bugfix-session.test.ts — apex and www resolve to the SAME domain) and
 * the live curl in Phase 8.4. On localhost the cookie is correctly host-only.
 */

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PASSWORD = "Session-E2E-Pw-7!q";

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`session persists (${vp.name})`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.use({ viewport: { width: vp.width, height: vp.height } });

    let admin: SupabaseClient;
    let uid = "";
    let email = "";
    const consoleErrors: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { autoRefreshToken: false, persistSession: false } },
      );
      email = `session-${vp.name}-${Date.now()}-${Math.floor(
        Math.random() * 1e6,
      )}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: PASSWORD,
        email_confirm: true,
      });
      if (error) throw error;
      uid = data.user!.id;
    });

    test.afterAll(async () => {
      if (uid) await admin.auth.admin.deleteUser(uid);
    });

    test.beforeEach(async ({ page }) => {
      consoleErrors.length = 0;
      page.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(m.text());
      });
      page.on("pageerror", (e) => consoleErrors.push(String(e)));
    });

    test("stays signed in across navigation between pages", async ({ page }) => {
      await signIn(page, email);
      // Signed-in nav shows the account menu, not "Sign in".
      await expect(page.getByTestId("nav-account")).toBeVisible();
      await expect(page.getByTestId("nav-signin")).toHaveCount(0);

      // Navigate away to a public content page and back.
      await page.goto("/parameters/hba1c");
      await expect(page.getByTestId("nav-account")).toBeVisible();

      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByTestId("nav-account")).toBeVisible();
      await expect(page.getByTestId("nav-signin")).toHaveCount(0);

      expect(consoleErrors).toEqual([]);
    });

    test("stays signed in across a full page reload", async ({ page }) => {
      await signIn(page, email);
      await page.reload();
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByTestId("nav-account")).toBeVisible();
      await expect(page.getByTestId("nav-signin")).toHaveCount(0);
      expect(consoleErrors).toEqual([]);
    });

    test("no horizontal scroll at 390px on the dashboard", async ({ page }) => {
      test.skip(vp.name !== "mobile", "mobile-only check");
      await signIn(page, email);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  });
}
