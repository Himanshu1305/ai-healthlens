/**
 * e2e/redesign-older-reports.spec.ts — PHASE 2B. A report analysed with an older
 * prompt (v2), and a report with NO analysis row at all, both render the full
 * redesigned structure — the deterministic summary, the number lines and the
 * one-liner on every parameter — with no empty summary heading and zero console
 * errors, at 390 and 1280.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_ROWS, analysisV2 } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Redesign-Older-Pw-7!v";

test.describe("PHASE 2B — older / missing-analysis reports render the redesigned structure", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let v2ReportId = "";
  let noAnalysisReportId = "";

  async function seedReport(withAnalysis: "v2" | "none"): Promise<string> {
    const reportId = crypto.randomUUID();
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
    if (withAnalysis === "v2") {
      await admin.from("analyses").insert({
        report_id: reportId,
        output: analysisV2(),
        language: "en",
        model: "seed",
        prompt_version: "v2",
      });
    }
    return reportId;
  }

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `redesign-older-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);
    v2ReportId = await seedReport("v2");
    noAnalysisReportId = await seedReport("none");
  });

  test.afterAll(async () => {
    for (const id of [v2ReportId, noAnalysisReportId]) {
      if (!id) continue;
      await admin.from("report_parameters").delete().eq("report_id", id);
      await admin.from("analyses").delete().eq("report_id", id);
      await admin.from("reports").delete().eq("id", id);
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
    for (const kind of ["v2", "none"] as const) {
      test(`${vp.name}: ${kind === "v2" ? "v2-analysis" : "no-analysis"} report renders the full structure`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await signIn(page);
        await page.goto(`/results/${kind === "v2" ? v2ReportId : noAnalysisReportId}`);

        // The deterministic summary renders (built from params, not analysis).
        await expect(page.getByTestId("report-summary")).toBeVisible();
        // A one-liner (what the parameter IS) is visible on a parameter — sourced
        // from content, independent of analysis version.
        await expect(page.getByTestId("param-oneliner").first()).toBeVisible();
        // A number line is visible.
        await expect(page.getByTestId("value-line").first()).toBeVisible();

        // Never a present-but-empty summary heading: the reading has real text.
        await expect(page.getByTestId("report-summary")).toContainText(/your|range|results/i);

        expect(errors, errors.join("\n")).toEqual([]);
      });
    }
  }
});
