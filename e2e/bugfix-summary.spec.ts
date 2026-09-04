import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/bugfix-summary.spec.ts — BUG 7. The results summary leads with the
 * out-of-range count, then breaks it into above/below; individual cards still
 * show the borderline distinction.
 */

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "Summary-E2E-Pw-5!v";

test.describe("results summary leads with the outside count (BUG 7)", () => {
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
    email = `summary-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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
    // 2 above (1 high, 1 borderline_high), 1 below (low), 1 uncomparable,
    // 2 within → 3 outside of 6. Borderline folds into "above".
    const mk = (raw: string, value: number, low: number, high: number, flag: string) => ({
      report_id: reportId,
      parameter_id: null,
      raw_name: raw,
      value,
      canonical_value: value,
      unit: "unit",
      ref_low: low,
      ref_high: high,
      ref_source: "printed_range",
      flag,
    });
    await admin.from("report_parameters").insert([
      mk("HbA1c", 8, 4, 6, "high"),
      mk("LDL", 102, 0, 100, "borderline_high"),
      mk("HDL", 30, 40, 60, "low"),
      mk("Mystery", 5, 0, 0, "unparsed"),
      mk("Sodium", 140, 135, 145, "normal"),
      mk("Potassium", 4, 3.5, 5, "normal"),
    ]);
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
    test(`headline is the outside count; breakdown shows above/below (${vp.name})`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);

      const headline = page.getByTestId("summary-headline");
      await expect(headline).toContainText("3 of 6");
      await expect(headline).toContainText("outside");

      const breakdown = page.getByTestId("summary-breakdown");
      await expect(breakdown).toContainText("2 above");
      await expect(breakdown).toContainText("1 below");

      // The borderline distinction still lives on the individual card.
      await expect(page.locator('[data-flag="borderline_high"]')).toHaveCount(1);

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
