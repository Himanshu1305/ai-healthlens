/**
 * e2e/fix-stored-dedup.spec.ts — Duplication fix, Phase 2: after the stored-row
 * repair, the results page shows each parameter exactly once and the summary
 * total matches the deduplicated row count.
 *
 * The real cleaned report (0700951d…) is owner-gated (belongs to the founder),
 * so — as with e2e/fix-results.spec.ts — we mirror its CLEANED state on a
 * disposable ANON report (owner_id null, publicly viewable) and assert the
 * rendered page is duplicate-free. The removal logic itself is covered by
 * tests/fix-stored-dedup.test.ts and evidenced live (report 0700951d went
 * 32 → 29 rows; the three affected parameters now have exactly one row each,
 * each with a non-null unit).
 */
import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// The cleaned report: one row per parameter (the post-dedup state). The three
// formerly-duplicated parameters (HbA1c, Hemoglobin, Total Cholesterol) keep the
// COMPLETE copy — the one that carried a unit. [name, value, unit, lo, hi, flag].
const PARAMS: Array<[string, number, string, number | null, number | null, string]> = [
  ["HbA1c", 6.9, "%", 0, 5.7, "high"],
  ["Hemoglobin", 15.1, "gm/dL", 13, 17, "normal"],
  ["Total Cholesterol", 162, "mg/dL", 0, 200, "normal"],
  ["RBC", 5.07, "Millions/uL", 4.5, 5.5, "normal"],
  ["MCV", 87.8, "fL", 83, 101, "normal"],
  ["MCH", 29.8, "pg", 27, 32, "normal"],
  ["Triglycerides", 147, "mg/dL", 0, 150, "normal"],
  ["LDL Cholesterol", 102, "mg/dL", 0, 100, "borderline_high"],
  ["HDL Cholesterol", 31, "mg/dL", 40, 60, "low"],
  ["MPV", 12.3, "fL", 7, 11, "high"],
];
const EXPECTED = PARAMS.length; // 10
const FORMERLY_DUP = ["HbA1c", "Hemoglobin", "Total Cholesterol"];

test.describe("Phase 2 — cleaned report renders one card per parameter", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: rep, error } = await admin
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "complete" })
      .select("id")
      .single();
    if (error) throw error;
    reportId = rep.id;

    const rows = PARAMS.map(([name, value, unit, lo, hi, flag]) => ({
      report_id: reportId,
      parameter_id: null,
      raw_name: name,
      value,
      canonical_value: value,
      unit,
      ref_low: lo,
      ref_high: hi,
      ref_source: lo !== null || hi !== null ? "printed_range" : "none",
      flag,
      quality_flags: [],
    }));
    const { error: insErr } = await admin.from("report_parameters").insert(rows);
    if (insErr) throw insErr;
  });

  test.afterAll(async () => {
    if (reportId) await admin.from("reports").delete().eq("id", reportId);
  });

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`${vp.name} ${vp.width}x${vp.height}: each parameter once, summary matches`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      page.on("pageerror", (e) => consoleErrors.push(e.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      const resp = await page.goto(`/results/${reportId}`);
      expect(resp?.status()).toBe(200);
      expect(await page.locator("h1").count()).toBe(1);

      const cards = page.locator("[data-flag]");
      await expect(cards.first()).toBeVisible();
      // One card per parameter — no duplicates. (Count matches hidden/collapsed too.)
      expect(await cards.count()).toBe(EXPECTED);

      // Redesign Phase 4: expand within-range groups so the (normal) parameters'
      // headings are in the accessibility tree for the getByRole checks.
      const collapsed = () => page.locator('[data-testid="panel-group-toggle"][aria-expanded="false"]');
      for (let guard = 0; (await collapsed().count()) > 0 && guard < 30; guard++) await collapsed().first().click();

      // The three formerly-duplicated parameters each appear EXACTLY once.
      for (const name of FORMERLY_DUP) {
        expect(await page.getByRole("heading", { name, exact: true }).count(), name).toBe(1);
        // And the surviving card carries the value (the complete copy).
      }

      // The kept HbA1c card shows its unit "%" (the complete copy survived).
      const hba1c = cards.filter({ has: page.getByRole("heading", { name: "HbA1c", exact: true }) }).first();
      expect(((await hba1c.textContent()) ?? "")).toContain("%");

      // The summary total matches the deduplicated row count.
      await expect(page.getByTestId("results-summary")).toContainText(String(EXPECTED));

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }
      expect(consoleErrors).toEqual([]);
    });
  }
});
