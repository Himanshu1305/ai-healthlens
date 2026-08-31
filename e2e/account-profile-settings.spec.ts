/**
 * e2e/account-profile-settings.spec.ts — Phase 2: Profile owns your data,
 * Settings owns your preferences, reachable from the account dropdown and
 * clearly distinguishable. The report COUNT matches the list length; deleting a
 * report removes it from the list (real interaction). Zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-PS-Pw-2!q";

async function seed(admin: SupabaseClient) {
  const email = `acct-ps-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  const reportIds: string[] = [];
  for (const date of ["2026-07-01", "2026-04-01"]) {
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid, owner_id: uid, report_type: "blood", status: "complete",
      report_date: date, lab_name: "MedPlus",
    });
  }
  return { uid, email, reportIds };
}

async function cleanup(admin: SupabaseClient, uid: string) {
  await admin.from("reports").delete().eq("owner_id", uid);
  if (uid) await admin.auth.admin.deleteUser(uid).catch(() => {});
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`Phase 2 profile/settings — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin);
    });
    test.afterAll(async () => ctx && cleanup(admin, ctx.uid));

    test("profile and settings are distinguishable; count matches; delete works", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await signIn(page, ctx.email);

      // Reach Profile by CLICKING the account dropdown (not goto).
      if (vp.mobile) {
        await page.getByTestId("nav-hamburger").click();
        await page.getByTestId("mobile-profile").click();
      } else {
        await page.getByTestId("nav-account").click();
        await page.getByTestId("nav-profile").click();
      }
      await expect(page).toHaveURL(/\/profile/);

      // Profile owns your data: report count + list + delete; NO consent toggles.
      await expect(page.getByTestId("profile-report-count")).toBeVisible();
      const rows = page.getByTestId("profile-report-row");
      await expect(rows).toHaveCount(2);
      await expect(page.getByTestId("profile-report-count")).toContainText(/2 reports/i);
      await expect(page.getByTestId("consent-analysis")).toHaveCount(0);

      // Settings owns preferences: reachable, and clearly a different page
      // (consents + newsletter live here, the report list does not).
      await page.goto("/settings");
      await expect(page.getByTestId("consent-analysis")).toBeVisible();
      await expect(page.getByTestId("newsletter-settings")).toBeVisible();
      await expect(page.getByTestId("profile-reports")).toHaveCount(0);

      // Delete a report on Profile → it disappears from the list, and the count
      // drops. Reload → still gone (persisted).
      await page.goto("/profile");
      await page.getByTestId("delete-report-start").first().click();
      await page.getByTestId("delete-report-confirm-button").click();
      await expect(page).toHaveURL(/\/profile/);
      await expect(page.getByTestId("profile-report-row")).toHaveCount(1);
      await page.reload();
      await expect(page.getByTestId("profile-report-row")).toHaveCount(1);
      await expect(page.getByTestId("profile-report-count")).toContainText(/1 report/i);

      if (vp.mobile) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
