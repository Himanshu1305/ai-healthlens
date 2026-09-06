import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

test.describe("day7 report-derived questions on the results page", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs a fully-processed report so doctor-question rows render");
  let admin: SupabaseClient;
  let reportId = "";

  const rows = [
    { raw_name: "Vitamin B12", value: 150, unit: "pg/mL", ref_low: 200, ref_high: 900, flag: "low" },
    { raw_name: "MCV", value: 104, unit: "fL", ref_low: 80, ref_high: 100, flag: "high" },
    { raw_name: "Hemoglobin", value: 14, unit: "g/dL", ref_low: 13, ref_high: 17, flag: "normal" },
  ];

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await admin
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "complete" })
      .select("id")
      .single();
    if (error) throw error;
    reportId = data.id;
    await admin.from("report_parameters").insert(
      rows.map((r) => ({
        report_id: reportId,
        parameter_id: null,
        raw_name: r.raw_name,
        value: r.value,
        canonical_value: r.value,
        unit: r.unit,
        ref_low: r.ref_low,
        ref_high: r.ref_high,
        ref_source: "printed_range",
        flag: r.flag,
        quality_flags: [],
      })),
    );
  });

  test.afterAll(async () => {
    if (reportId) await admin.from("reports").delete().eq("id", reportId);
  });

  test("grouped questions render, name the user's real numbers, and expand", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(`/results/${reportId}`);

    const section = page.getByTestId("doctor-questions");
    await expect(section).toBeVisible();
    // Cross-parameter combination question, naming the real values from the report.
    await expect(section).toContainText("150 pg/mL");
    await expect(section).toContainText("104 fL");
    await expect(section).toContainText("About this result");

    // Later group is an accordion on mobile — present in DOM, expands on click.
    const later = page.getByTestId("qgroup-what_to_do_next");
    if (await later.count()) {
      const body = later.locator("[data-disclosure-body]");
      await expect(body).toBeAttached();
      await later.getByRole("button").click();
      await expect(body).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
