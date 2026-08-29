/**
 * e2e/fix-range-context.spec.ts — Duplication fix, Phase 3: the cited
 * reference-range context note (HbA1c) renders beneath the range on BOTH the
 * parameter page and the results card, is calm (muted, not red), and never
 * breaks the layout at 390px.
 */
import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

async function classOf(loc: import("@playwright/test").Locator): Promise<string> {
  return (await loc.getAttribute("class")) ?? "";
}

for (const vp of VIEWPORTS) {
  test.describe(`fix-range-context parameter page (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("/parameters/hba1c shows a calm, cited range-context note", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      const res = await page.goto("/parameters/hba1c");
      expect(res?.status()).toBe(200);

      const note = page.getByTestId("range-context").first();
      await expect(note).toBeVisible();
      await expect(note).toContainText(/doctor/i);
      // Calm styling: muted text, never the critical/red token.
      const cls = await classOf(note);
      expect(cls).toContain("text-muted");
      expect(cls).not.toMatch(/status-critical|text-red|bg-red/);

      // A parameter WITHOUT a range context renders no note (no empty box).
      await page.goto("/parameters/rbc");
      await expect(page.getByTestId("range-context")).toHaveCount(0);

      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
      expect(errors).toEqual([]);
    });
  });
}

test.describe("fix-range-context results card", () => {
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
    await admin.from("report_parameters").insert([
      {
        report_id: reportId, parameter_id: null, raw_name: "HbA1c",
        value: 6.9, canonical_value: 6.9, unit: "%",
        ref_low: 0, ref_high: 5.7, ref_source: "printed_range", flag: "high", quality_flags: [],
      },
      {
        report_id: reportId, parameter_id: null, raw_name: "Hemoglobin",
        value: 15.1, canonical_value: 15.1, unit: "gm/dL",
        ref_low: 13, ref_high: 17, ref_source: "printed_range", flag: "normal", quality_flags: [],
      },
    ]);
  });

  test.afterAll(async () => {
    if (reportId) await admin.from("reports").delete().eq("id", reportId);
  });

  for (const vp of VIEWPORTS) {
    test(`${vp.name}: HbA1c card shows the note beneath the range; not red`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      const res = await page.goto(`/results/${reportId}`);
      expect(res?.status()).toBe(200);

      // Redesign Phase 4: expand any collapsed within-range groups so the card is
      // on screen regardless of its flag.
      const collapsed = () => page.locator('[data-testid="panel-group-toggle"][aria-expanded="false"]');
      for (let guard = 0; (await collapsed().count()) > 0 && guard < 30; guard++) await collapsed().first().click();

      const hba1cCard = page
        .locator("[data-flag]")
        .filter({ has: page.getByRole("heading", { name: "HbA1c", exact: true }) })
        .first();
      await expect(hba1cCard).toBeVisible();
      const note = hba1cCard.getByTestId("range-context");
      await expect(note).toBeVisible();
      await expect(note).toContainText(/doctor/i);
      const cls = await classOf(note);
      expect(cls).toContain("text-muted");
      expect(cls).not.toMatch(/status-critical|text-red|bg-red/);

      // The Hemoglobin card (no range context) shows no note.
      const hbCard = page
        .locator("[data-flag]")
        .filter({ has: page.getByRole("heading", { name: "Hemoglobin", exact: true }) })
        .first();
      await expect(hbCard.getByTestId("range-context")).toHaveCount(0);

      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
      expect(errors).toEqual([]);
    });
  }
});
