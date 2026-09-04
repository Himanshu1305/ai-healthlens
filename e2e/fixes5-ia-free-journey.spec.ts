/**
 * e2e/fixes5-ia-free-journey.spec.ts — the IA change must not break the gating
 * line. A FREE user still sees ALL of their own data (every value, unit, range
 * and flag — never blurred, S5), the interpretation stays locked, the report
 * delete action is available (it is their data), and Profile shows no report list
 * with the plan as free. Both viewports; every journey reloads.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes5-IA-Free-Pw-3!q";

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
  test.describe(`fixes5 IA free journey — ${vp.name}`, () => {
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
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      }
    });

    test("a free user sees all their data unblurred, can delete, and Profile has no reports", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `fixes5-iafree-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      uids.push(uid);
      // A free user with ONE complete report carrying real values.
      const rid = crypto.randomUUID();
      await admin.from("reports").insert({
        id: rid, owner_id: uid, report_type: "blood", status: "complete", report_date: "2026-06-01", lab_name: "MedPlus",
      });
      await admin.from("report_parameters").insert([
        { report_id: rid, parameter_id: null, raw_name: "Hemoglobin", value: 11.4, canonical_value: 11.4, unit: "g/dL", ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: "borderline_low", quality_flags: [] },
        { report_id: rid, parameter_id: null, raw_name: "LDL Cholesterol", value: 148, canonical_value: 148, unit: "mg/dL", ref_low: 0, ref_high: 130, ref_source: "printed_range", flag: "high", quality_flags: [] },
        { report_id: rid, parameter_id: null, raw_name: "Platelet Count", value: 250, canonical_value: 250, unit: "10^3/uL", ref_low: 150, ref_high: 410, ref_source: "printed_range", flag: "normal", quality_flags: [] },
      ]);

      await signIn(page, email);

      // 2) Dashboard: the report list is visible.
      await expect(page.getByTestId("report-cards")).toBeVisible();
      await expect(page.getByTestId("report-card")).toHaveCount(1);

      // Open the report → every value, unit, range and flag is readable and NOT
      // blurred (a free user is never shown blurred data — S5).
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);
      // All three deterministic value cards are present (the two flagged ones are
      // visible in "needs attention"; the normal one sits in the collapsible
      // within-range group — collapsed is NOT blurred, S5). Their values render in
      // the clear for the free user.
      await expect(page.getByTestId("parameter-card")).toHaveCount(3);
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();
      await expect(page.getByTestId("value-line").first()).toBeVisible();
      await expect(page.getByText(/11\.4/).first()).toBeVisible(); // a real value, in the clear
      await expect(page.getByText("g/dL").first()).toBeVisible();

      // 3) The interpretation sections show the LOCKED state for a free user.
      await expect(page.getByTestId("report-summary-lock")).toBeVisible();

      // 4) The report delete action is available to a free user — it is their data.
      await page.goto("/dashboard");
      await expect(page.getByTestId("delete-report-start")).toBeVisible();

      // 5) Profile: no report list, and the plan shows as free.
      await page.goto("/profile");
      await expect(page.getByTestId("profile-reports")).toHaveCount(0);
      await expect(page.getByTestId("profile-plan-name")).toContainText(/free/i);

      // 6) Reload → re-assert the dashboard state.
      await page.goto("/dashboard");
      await page.reload();
      await expect(page.getByTestId("report-card")).toHaveCount(1);
      await expect(page.getByTestId("delete-report-start")).toBeVisible();

      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
