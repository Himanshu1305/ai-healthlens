/**
 * e2e/redesign-pdf.spec.ts — PHASE 6. The test that would have caught the live
 * bug: as a pro fixture, open the doctor tab, click "Download for your doctor" and
 * assert a real download EVENT fires and the file is non-empty. There is NO mock —
 * the in-runtime pdf-lib generator produces the real bytes, so this proves the
 * whole path works without any Browser Rendering secrets.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";
import { FOUNDER_ROWS, FOUNDER_V3_ANALYSIS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Redesign-Pdf-Pw-7!v";

test.describe("PHASE 6 — the doctor PDF really downloads", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `redesign-pdf-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);

    reportId = crypto.randomUUID();
    await admin.from("reports").insert({ id: reportId, owner_id: uid, report_type: "blood", status: "complete" });
    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map((dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
    await admin.from("report_parameters").insert(
      FOUNDER_ROWS.map((r) => ({
        report_id: reportId,
        parameter_id: idByName.get(r.parameters?.display_name ?? "") ?? null,
        raw_name: r.raw_name,
        value: r.value,
        canonical_value: r.canonical_value,
        unit: r.unit,
        ref_low: r.ref_low,
        ref_high: r.ref_high,
        ref_source: r.ref_source,
        flag: r.flag,
        quality_flags: [],
      })),
    );
    await admin.from("analyses").insert({
      report_id: reportId,
      output: FOUNDER_V3_ANALYSIS,
      language: "en",
      model: "seed",
      prompt_version: "v3",
    });
  });

  test.afterAll(async () => {
    if (reportId) {
      await admin.from("report_parameters").delete().eq("report_id", reportId);
      await admin.from("analyses").delete().eq("report_id", reportId);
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
    test(`${vp.name}: clicking Download for your doctor fires a real, non-empty download`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);

      // Open the "For your doctor" tab and click the real button (no route mock).
      await page.getByTestId("tab-doctor").click();
      const btn = page.getByTestId("doctor-pdf-button");
      await expect(btn).toBeVisible();

      const downloadPromise = page.waitForEvent("download");
      await btn.click();
      const download = await downloadPromise; // the download event actually fired
      const path = await download.path();
      expect(path).toBeTruthy();
      // The file is non-empty.
      expect(statSync(path!).size).toBeGreaterThan(500);
      // No calm-error surfaced (the old bug rendered doctor-pdf-error instead).
      await expect(page.getByTestId("doctor-pdf-error")).toHaveCount(0);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
