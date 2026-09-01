/**
 * e2e/fixes4-consent.spec.ts — Phase 5: privacy consents at signup, never
 * pre-ticked. A signed-in user with no recorded consent reaches /consent, sees
 * all three checkboxes UNCHECKED, cannot continue without the analysis consent,
 * ticks + submits, and the choices are reflected in Settings and survive a reload.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes4-Consent-Pw-5!q";

async function seed(admin: SupabaseClient) {
  const email = `fixes4-consent-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return { uid: data.user!.id, email }; // no user_consents rows → not consented
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe("Phase 5 consents at signup", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  const uids: string[] = [];

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });
  test.afterAll(async () => {
    for (const uid of uids) {
      await admin.from("user_consents").delete().eq("user_id", uid);
      await admin.auth.admin.deleteUser(uid).catch(() => {});
    }
  });

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`consents render unchecked, record, and persist — ${vp.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const ctx = await seed(admin);
      uids.push(ctx.uid);
      await signIn(page, ctx.email);

      // The consent screen (reached via the confirmation callback in production).
      await page.goto("/consent");
      const analysis = page.locator('input[name="analysis"]');
      const longitudinal = page.locator('input[name="longitudinal_storage"]');
      const email = page.locator('input[name="email"]');
      // NONE pre-ticked (S3).
      await expect(analysis).not.toBeChecked();
      await expect(longitudinal).not.toBeChecked();
      await expect(email).not.toBeChecked();

      // Cannot continue without analysis → an honest required error. The button is
      // aria-disabled until analysis is ticked (which Playwright treats as
      // disabled), so force the click to prove the client-side guard fires.
      await page.getByTestId("consent-continue").click({ force: true });
      await expect(page.getByTestId("consent-error")).toBeVisible();
      await expect(page).toHaveURL(/\/consent/);

      // Tick analysis + email (decline longitudinal), continue → recorded.
      await analysis.check();
      await email.check();
      await page.getByTestId("consent-continue").click();
      await expect(page).toHaveURL(/\/dashboard/);

      // Settings reflects the recorded choices; a reload keeps them.
      await page.goto("/settings");
      await expect(page.getByTestId("consent-analysis")).toContainText(/on/i);
      await expect(page.getByTestId("consent-email")).toContainText(/on/i);
      await expect(page.getByTestId("consent-longitudinal_storage")).toContainText(/off/i);
      await page.reload();
      await expect(page.getByTestId("consent-analysis")).toContainText(/on/i);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
