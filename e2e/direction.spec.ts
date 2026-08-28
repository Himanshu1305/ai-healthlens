import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MOCK_REPORT_PARAMETERS } from "../fixtures/mock-report";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

test.describe("day7 direction chip — parameter page", () => {
  for (const width of [390, 1280]) {
    test(`chip renders with icon + text label at ${width}px, no console errors`, async ({
      page,
    }) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width, height: 844 });
      // HDL is higher_is_better — a directional (green) chip.
      await page.goto("/parameters/hdl-cholesterol");
      const chip = page.getByTestId("direction-chip");
      await expect(chip).toBeVisible();
      await expect(chip).toContainText(/generally better/i); // text label, not icon-only
      await expect(chip).toHaveAttribute("data-direction", "higher_is_better");
      // Never red.
      const cls = (await chip.getAttribute("class")) ?? "";
      expect(cls).not.toMatch(/red|status-critical/);
      expect(errors).toEqual([]);
    });
  }

  test("a balance parameter shows the new best-within-range chip", async ({ page }) => {
    await page.goto("/parameters/sodium");
    const chip = page.getByTestId("direction-chip");
    await expect(chip).toBeVisible();
    await expect(chip).toHaveAttribute("data-direction", "balance");
    // Content V2 (Phase 1): the balance label is now self-explanatory.
    await expect(chip).toContainText(/best within range, not higher or lower/i);
    await expect(chip).not.toContainText(/kept in balance/i);
  });
});

test.describe("day7 direction chip — results card", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  let reportId = "";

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
    // Resolve real dictionary ids so matched rows enrich (the direction chip +
    // "Learn about" link are gated on parameter_id — Phase 4.4).
    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map(
      (dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]),
    );
    await admin.from("report_parameters").insert(
      MOCK_REPORT_PARAMETERS.map((p) => ({
        report_id: reportId,
        parameter_id: idByName.get(p.canonical) ?? null,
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
  });

  test.afterAll(async () => {
    if (reportId) await admin.from("reports").delete().eq("id", reportId);
  });

  test("flagged card shows a direction chip alongside (not replacing) the flag chip", async ({
    page,
  }) => {
    await page.goto(`/results/${reportId}`);
    // LDL Cholesterol is flagged (borderline_high) and is lower_is_better.
    const ldlCard = page.locator('[data-flag]').filter({ hasText: "LDL Cholesterol" }).first();
    await expect(ldlCard).toBeVisible();
    const chip = ldlCard.getByTestId("direction-chip");
    await expect(chip).toBeVisible();
    await expect(chip).toContainText(/lower is generally better/i);
    // The flag chip is still present (direction never replaces it).
    await expect(ldlCard).toContainText(/slightly outside|above your lab|below your lab/i);
  });
});
