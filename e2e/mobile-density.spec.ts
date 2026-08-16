import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MOCK_REPORT_PARAMETERS, MOCK_DOCTOR_QUESTIONS } from "../fixtures/mock-report";

/**
 * Day 7 D6 — page-height budgets at 390px, enforced as regression tests. These
 * turn "feels too long" into a failing test. The console.log lines record the
 * actual heights so the before/after improvement is captured in the run output.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// D6 budgets.
const BUDGET = {
  results14: 6000, // results page with 14 parameters
  parameter: 9000, // a parameter page
  dashboard3: 3500, // dashboard with 3 reports
};

async function docHeight(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollHeight);
}

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
}

test.use({ viewport: { width: 390, height: 844 } });

test.describe("mobile density — parameter page (no DB)", () => {
  test("parameter page within height budget + no horizontal scroll", async ({ page }) => {
    await page.goto("/parameters/hemoglobin");
    await expect(page.locator("h1")).toBeVisible();
    const h = await docHeight(page);
    console.log(`[height] parameter page (hemoglobin): ${h}px (budget ${BUDGET.parameter})`);
    expect(await noHorizontalScroll(page)).toBe(true);
    expect(h).toBeLessThanOrEqual(BUDGET.parameter);
  });
});

test.describe("mobile density — results & dashboard (DB)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  const PASSWORD = "Density-E2E-9!x";
  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let anonReportId = "";
  const dashReportIds: string[] = [];

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Anon report with 14 parameters for the results-page budget.
    const { data: r, error: rErr } = await admin
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "complete" })
      .select("id")
      .single();
    if (rErr) throw rErr;
    anonReportId = r.id;
    await admin.from("report_parameters").insert(
      MOCK_REPORT_PARAMETERS.map((p) => ({
        report_id: anonReportId,
        parameter_id: null,
        raw_name: p.canonical,
        value: p.value,
        canonical_value: p.value,
        unit: p.unit,
        ref_low: p.refLow,
        ref_high: p.refHigh,
        ref_source: "printed_range",
        flag: p.flag,
        quality_flags: [],
      })),
    );
    await admin.from("analyses").insert({
      report_id: anonReportId,
      output: {
        summary: "Seeded analysis for density e2e.",
        urgentCare: false,
        parameters: MOCK_REPORT_PARAMETERS.map((p) => ({
          canonicalName: p.canonical,
          explanation: "",
          flagContext: p.flag,
          lifestyle: { diet: [], exercise: [], other: [] },
        })),
        overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
        doctorDiscussionPoints: [...MOCK_DOCTOR_QUESTIONS],
        language: "en",
      },
    });

    // Authed user with 3 reports for the dashboard budget.
    email = `day7-density-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data: u, error: uErr } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (uErr) throw uErr;
    uid = u.user!.id;
    for (let i = 0; i < 3; i++) {
      const { data, error } = await admin
        .from("reports")
        .insert({ owner_id: uid, report_type: "blood", status: "complete" })
        .select("id")
        .single();
      if (error) throw error;
      dashReportIds.push(data.id);
    }
  });

  test.afterAll(async () => {
    if (anonReportId) await admin.from("reports").delete().eq("id", anonReportId);
    for (const id of dashReportIds) await admin.from("reports").delete().eq("id", id);
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  test("results page (14 params) within height budget + no horizontal scroll", async ({ page }) => {
    await page.goto(`/results/${anonReportId}`);
    await expect(page.getByTestId("results-summary")).toBeVisible();
    const h = await docHeight(page);
    console.log(`[height] results page (14 params): ${h}px (budget ${BUDGET.results14})`);
    expect(await noHorizontalScroll(page)).toBe(true);
    expect(h).toBeLessThanOrEqual(BUDGET.results14);
  });

  test("dashboard (3 reports) within height budget + no horizontal scroll", async ({ page }) => {
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    const h = await docHeight(page);
    console.log(`[height] dashboard (3 reports): ${h}px (budget ${BUDGET.dashboard3})`);
    expect(await noHorizontalScroll(page)).toBe(true);
    expect(h).toBeLessThanOrEqual(BUDGET.dashboard3);
  });
});
