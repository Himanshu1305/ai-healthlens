/**
 * e2e/redesign-compare.spec.ts — PHASE 7. The comparison page now has a change
 * summary, a one-liner for every parameter, both patient names, and a working PDF.
 * The table scrolls within its own container without the page scrolling sideways.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Redesign-Compare-Pw-7!v";

// Two reports for one person; values move between them.
const REPORTS: Array<{ date: string; rows: Array<[string, number, string, number, number, string]> }> = [
  {
    date: "2026-08-01",
    rows: [
      ["Hemoglobin", 12.1, "g/dL", 12, 15, "normal"],
      ["LDL Cholesterol", 130, "mg/dL", 0, 100, "borderline_high"],
      ["RBC", 4.0, "million/µL", 3.8, 4.8, "normal"],
    ],
  },
  {
    date: "2026-05-01",
    rows: [
      ["Hemoglobin", 11.4, "g/dL", 12, 15, "borderline_low"],
      ["LDL Cholesterol", 160, "mg/dL", 0, 100, "high"],
      ["RBC", 4.0, "million/µL", 3.8, 4.8, "normal"],
    ],
  },
];

test.describe("PHASE 7 — comparison page: summary, one-liners, names, PDF", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  const reportIds: string[] = [];

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `redesign-compare-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);

    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map((dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));

    for (const rep of REPORTS) {
      const rid = crypto.randomUUID();
      reportIds.push(rid);
      await admin.from("reports").insert({
        id: rid,
        owner_id: uid,
        report_type: "blood",
        status: "complete",
        report_date: rep.date,
        // Plaintext name — decryptName tolerates legacy plaintext (display only).
        patient_name: "Asha Kumar",
      });
      await admin.from("report_parameters").insert(
        rep.rows.map(([display, value, unit, lo, hi, flag]) => ({
          report_id: rid,
          parameter_id: idByName.get(display) ?? null,
          raw_name: display,
          value,
          canonical_value: value,
          unit,
          ref_low: lo,
          ref_high: hi,
          ref_source: "printed_range",
          flag,
          quality_flags: [],
        })),
      );
    }
  });

  test.afterAll(async () => {
    for (const rid of reportIds) {
      await admin.from("report_parameters").delete().eq("report_id", rid);
      await admin.from("reports").delete().eq("id", rid);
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
    test(`${vp.name}: change summary, one-liners, both names, working PDF`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto("/dashboard/compare");

      // The change summary is visible and names a moved parameter (unlimited → unlocked).
      const summary = page.getByTestId("compare-summary");
      await expect(summary).toBeVisible();
      await expect(summary).toContainText(/rose from|fell from/);
      await expect(summary).toContainText("Hemoglobin");

      // A one-liner is visible for a parameter in the table.
      await expect(page.getByTestId("compare-oneliner").first()).toBeVisible();

      // Both report columns show the patient name.
      expect(await page.getByTestId("compare-patient-name").count()).toBe(2);
      await expect(page.getByTestId("compare-patient-name").first()).toContainText("Asha Kumar");

      // The PDF from the comparison page fires a real, non-empty download.
      const dlPromise = page.waitForEvent("download");
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dlPromise;
      const path = await download.path();
      expect(statSync(path!).size).toBeGreaterThan(500);

      // The table scrolls within its container; the PAGE never scrolls sideways.
      await expect(page.getByTestId("compare-scroll")).toBeVisible();
      if (vp.width === 390) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
