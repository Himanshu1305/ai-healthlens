import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PASSWORD = "Day9-Dash-Pw-9!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

test.describe("day9 dashboard — report history cards", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let flaggedReportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `day9-dash-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);

    // Report A — complete, dated, with a flagged value.
    const a = await admin
      .from("reports")
      .insert({
        owner_id: uid,
        report_type: "blood",
        status: "complete",
        report_date: "2024-10-10",
        lab_name: "MedPlus",
        panel_summary: ["hematology", "lipids"],
      })
      .select("id")
      .single();
    flaggedReportId = a.data!.id;
    await admin.from("report_parameters").insert([
      { report_id: flaggedReportId, raw_name: "Hemoglobin", value: 14, canonical_value: 14, unit: "g/dL", flag: "normal", ref_low: 13, ref_high: 17 },
      { report_id: flaggedReportId, raw_name: "LDL Cholesterol", value: 148, canonical_value: 148, unit: "mg/dL", flag: "high", ref_low: 0, ref_high: 130 },
    ]);

    // Report B — complete, NO printed date, unknown lab, all normal.
    const b = await admin
      .from("reports")
      .insert({
        owner_id: uid,
        report_type: "blood",
        status: "complete",
        report_date: null,
        lab_name: null,
        panel_summary: ["thyroid"],
      })
      .select("id")
      .single();
    await admin.from("report_parameters").insert([
      { report_id: b.data!.id, raw_name: "TSH", value: 2.1, canonical_value: 2.1, unit: "uIU/mL", flag: "normal", ref_low: 0.27, ref_high: 4.2 },
    ]);
  });

  test.afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid); // cascades reports + params
  });

  for (const vp of VIEWPORTS) {
    test(`renders cards, no console errors, click-through (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Sign in and land on the dashboard.
      await page.goto("/login?next=%2Fdashboard");
      const form = page.getByTestId("password-form");
      await form.locator('input[name="email"]').fill(email);
      await form.locator('input[name="password"]').fill(PASSWORD);
      await form.getByRole("button", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/dashboard/);

      // Exactly one h1.
      await expect(page.locator("h1")).toHaveCount(1);

      // Cards are visibly rendered.
      const cards = page.getByTestId("report-card");
      await expect(cards.first()).toBeVisible();
      await expect(cards).toHaveCount(2);

      // Finding 4: the card no longer surfaces a single headline value — the
      // flag count is enough. Assert the count is shown and NO headline renders.
      await expect(page.getByTestId("card-headline")).toHaveCount(0);
      await expect(page.getByTestId("card-flags").first()).toBeVisible();
      // The undated report is explicitly labelled as an upload date.
      await expect(page.getByText(/Uploaded /).first()).toBeVisible();
      // Unknown lab never blank.
      await expect(page.getByText("Lab not identified").first()).toBeVisible();

      // No horizontal page scroll at mobile width.
      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }

      // Tap target ≥ 44px.
      const box = await cards.first().boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);

      // Clicking a card navigates to that report's results page.
      const dated = page.getByTestId("report-card").filter({ hasText: "10 Oct 2024" });
      await dated.click();
      await expect(page).toHaveURL(new RegExp(`/results/${flaggedReportId}`));

      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  }
});
