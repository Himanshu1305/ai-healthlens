import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PASSWORD = "Day9-Cmp-Pw-9!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

test.describe("day9 comparison — last 3 reports", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `day9-cmp-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);

    // Three dated, completed reports with overlapping params across two panels;
    // the lipid panel has a flagged value (expanded by default).
    const dates = ["2024-01-03", "2024-05-12", "2024-10-10"];
    for (let i = 0; i < 3; i++) {
      const { data: r } = await admin
        .from("reports")
        .insert({
          owner_id: uid,
          report_type: "blood",
          status: "complete",
          report_date: dates[i],
          lab_name: "MedPlus",
          panel_summary: ["lipids", "hematology"],
          created_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
        })
        .select("id")
        .single();
      await admin.from("report_parameters").insert([
        { report_id: r!.id, raw_name: "LDL Cholesterol", canonical_value: 130 + i * 9, value: 130 + i * 9, unit: "mg/dL", flag: i === 2 ? "high" : "normal", ref_low: 0, ref_high: 130 },
        { report_id: r!.id, raw_name: "Hemoglobin", canonical_value: 14, value: 14, unit: "g/dL", flag: "normal", ref_low: 13, ref_high: 17 },
      ]);
    }
  });

  test.afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  for (const vp of VIEWPORTS) {
    test(`renders, sticky column, collapse, no console errors (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Sign in, then reach compare BY CLICKING from the dashboard (not by URL).
      await page.goto("/login?next=%2Fdashboard");
      const form = page.getByTestId("password-form");
      await form.locator('input[name="email"]').fill(email);
      await form.locator('input[name="password"]').fill(PASSWORD);
      await form.getByRole("button", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/dashboard/);

      await page.getByTestId("compare-link").first().click();
      await expect(page).toHaveURL(/\/dashboard\/compare/);

      // Exactly one h1.
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toContainText("Compare your last 3 reports");

      // A real table with header cells. All three reports are from the SAME lab
      // (MedPlus) with identical ranges, so a shared "Reference range" column
      // renders (FIXES2 Phase 2): Parameter + Reference range + 3 dates = 5.
      await expect(page.locator("table thead th")).toHaveCount(5);
      await expect(page.getByTestId("compare-range-header")).toBeVisible();
      await expect(page.getByTestId("compare-row").first()).toBeVisible();

      // The compare table container is the horizontal scroller (not the page).
      const container = page.getByTestId("compare-scroll");
      const overflowX = await container.evaluate((el) => getComputedStyle(el).overflowX);
      expect(["auto", "scroll"]).toContain(overflowX);

      // No horizontal PAGE scroll at 390px.
      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }

      // Group expand/collapse works on click (the lipid group is open by default).
      const rowsBefore = await page.getByTestId("compare-row").count();
      await page.getByTestId("compare-group-toggle").first().click();
      const rowsAfter = await page.getByTestId("compare-row").count();
      expect(rowsAfter).toBeLessThan(rowsBefore);

      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  }
});
