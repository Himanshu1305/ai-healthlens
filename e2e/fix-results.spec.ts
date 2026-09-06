/**
 * e2e/fix-results.spec.ts — PHASE 4: the results page renders corrected flags,
 * no duplicates, a coherent summary, and never a contradictory message. Seeds a
 * 32-parameter report mirroring the failing report (0700951d…) with the
 * post-fix flags (already deduplicated: one row per parameter).
 */
import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)

// [displayName, value, refLow, refHigh, flag]. Flags are the frozen-correct
// results (Calcium/LDL land in the 5% borderline band).
const PARAMS: Array<[string, number | null, number | null, number | null, string]> = [
  ["Calcium", 8.5, 8.8, 10.6, "borderline_low"],
  ["HDL Cholesterol", 31, 40, 60, "low"],
  ["LDL Cholesterol", 102, 0, 100, "borderline_high"],
  ["MPV", 12.3, 7, 11, "high"],
  ["Basophils", 1.1, 0, 1, "high"],
  ["Platelet Count", 1.61, 1.5, 4, "normal"],
  ["Triglycerides", 147, 0, 150, "normal"],
  ["MCV", 87.8, 83, 101, "normal"],
  ["Hemoglobin", 15.1, 13, 17, "normal"],
  ["HbA1c", 6.9, 4, 5.6, "high"],
  ["Total Cholesterol", 162, 0, 200, "normal"],
  ["Creatinine", 1.01, null, null, "unparsed"], // legitimately uncomparable
  ["RBC", 5.1, 4.5, 5.5, "normal"],
  ["WBC", 7200, 4000, 10000, "normal"],
  ["Hematocrit (PCV)", 45, 40, 50, "normal"],
  ["MCH", 29, 27, 32, "normal"],
  ["MCHC", 33, 32, 36, "normal"],
  ["RDW", 13, 11.5, 14.5, "normal"],
  ["Neutrophils", 60, 40, 80, "normal"],
  ["Lymphocytes", 30, 20, 40, "normal"],
  ["Monocytes", 6, 2, 10, "normal"],
  ["Eosinophils", 3, 1, 6, "normal"],
  ["Absolute Neutrophil Count", 4300, 2000, 7000, "normal"],
  ["Absolute Lymphocyte Count", 2100, 1000, 3000, "normal"],
  ["Absolute Monocyte Count", 430, 200, 1000, "normal"],
  ["Absolute Eosinophil Count", 215, 20, 500, "normal"],
  ["Absolute Basophil Count", 70, 0, 100, "normal"],
  ["VLDL Cholesterol", 29, 0, 30, "normal"],
  ["Fasting Glucose", 92, 70, 100, "normal"],
  ["Vitamin B12", 450, 200, 900, "normal"],
  ["Vitamin D (25-OH)", 35, 30, 100, "normal"],
  ["TSH", 2.1, 0.4, 4.0, "normal"],
];

test.describe("PHASE 4 — results render corrected flags without contradictions", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs a fully-processed report so corrected flags render");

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

    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map(
      (dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]),
    );
    const rows = PARAMS.map(([name, value, lo, hi, flag]) => ({
      report_id: reportId,
      parameter_id: idByName.get(name) ?? null,
      raw_name: name,
      value,
      canonical_value: value,
      unit: "",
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
    test(`${vp.name} ${vp.width}x${vp.height}: correct flags, one h1, no contradictions`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      page.on("pageerror", (e) => consoleErrors.push(e.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      const resp = await page.goto(`/results/${reportId}`);
      expect(resp?.status()).toBe(200);

      // Exactly one h1.
      expect(await page.locator("h1").count()).toBe(1);

      const cards = page.locator("[data-flag]");
      await expect(cards.first()).toBeVisible();
      // 32 parameters → 32 cards (deduplicated: one per parameter). Counting the
      // attribute matches hidden (collapsed) cards too.
      expect(await cards.count()).toBe(32);

      // Redesign Phase 4: within-range results are collapsed by panel. Expand ALL
      // groups so the (normal) parameters' headings are in the accessibility tree
      // for the getByRole checks below. Click the first still-collapsed toggle
      // until none remain (the locator set shrinks as each flips open).
      const collapsed = () => page.locator('[data-testid="panel-group-toggle"][aria-expanded="false"]');
      for (let guard = 0; (await collapsed().count()) > 0 && guard < 30; guard++) {
        await collapsed().first().click();
      }

      // Corrected flags on the key rows (via the card's data-flag attribute).
      const flagOf = async (name: string) =>
        cards.filter({ has: page.getByRole("heading", { name, exact: true }) }).first().getAttribute("data-flag");
      expect(await flagOf("Calcium")).toBe("borderline_low");
      expect(await flagOf("HDL Cholesterol")).toBe("low");
      expect(await flagOf("LDL Cholesterol")).toBe("borderline_high");
      expect(await flagOf("MPV")).toBe("high");

      // No card shows both "couldn't read" and "within your lab's range".
      const n = await cards.count();
      for (let i = 0; i < n; i++) {
        const txt = ((await cards.nth(i).textContent()) ?? "").toLowerCase();
        const both = txt.includes("couldn't read") && txt.includes("within your lab's range");
        expect(both).toBe(false);
      }

      // Each duplicated parameter appears exactly once.
      for (const name of ["HbA1c", "Hemoglobin", "Total Cholesterol"]) {
        expect(await page.getByRole("heading", { name, exact: true }).count()).toBe(1);
      }

      // Summary references the full total (32).
      await expect(page.getByTestId("results-summary")).toContainText("32");

      // No horizontal scroll at mobile width.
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
