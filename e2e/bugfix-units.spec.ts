import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/bugfix-units.spec.ts — BUG 6 end-to-end. A matched Platelet Count printed
 * as "1.61 Lakhs/cumm" (dictionary canonical_unit is "/µL") must render with the
 * lab's PRINTED unit, never the absurd "1.61 /µL".
 */

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "Units-E2E-Pw-4!w";
// The live Platelet Count parameter — canonical_unit "/µL" (the wrong unit that
// used to override the printed one).
const PLATELET_ID = "1b199db7-6884-483f-880f-caaa5bcfd31d";

test.describe("unit display (BUG 6)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    email = `units-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);

    reportId = crypto.randomUUID();
    await admin.from("reports").insert({
      id: reportId,
      owner_id: uid,
      report_type: "blood",
      status: "complete",
    });
    await admin.from("report_parameters").insert({
      report_id: reportId,
      parameter_id: PLATELET_ID,
      raw_name: "Platelet Count",
      value: 1.61,
      canonical_value: 1.61,
      unit: "Lakhs/cumm",
      ref_low: 1.5,
      ref_high: 4,
      ref_source: "printed_range",
      flag: "normal",
    });
  });

  test.afterAll(async () => {
    if (reportId) {
      await admin.from("report_parameters").delete().eq("report_id", reportId);
      await admin.from("reports").delete().eq("id", reportId);
    }
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  async function signIn(page: Page) {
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
    test(`shows the printed unit, not /µL (${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);

      // Redesign Phase 4: within-range results collapse by panel — expand to reach
      // the (normal) Platelet Count card.
      const collapsed = () => page.locator('[data-testid="panel-group-toggle"][aria-expanded="false"]');
      for (let guard = 0; (await collapsed().count()) > 0 && guard < 30; guard++) await collapsed().first().click();

      const card = page.locator('[data-flag="normal"]').first();
      await expect(card).toBeVisible();
      // The value + printed unit, and the range, both read "Lakhs/cumm".
      await expect(card).toContainText("Lakhs/cumm");
      await expect(card).not.toContainText("/µL");
    });
  }
});
