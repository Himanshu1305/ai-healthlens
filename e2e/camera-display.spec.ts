import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { encrypt } from "../lib/crypto/fields";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Phase 4 Playwright: the patient name renders on the results page, is absent
 * cleanly when null, and survives a long name at 390px without horizontal
 * scroll. Zero console errors / pageerrors throughout.
 */
test.describe("camera: patient name on the results page", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  const ids: Record<string, string> = {};

  async function seed(key: string, name: string | null) {
    const { data, error } = await admin
      .from("reports")
      .insert({
        owner_id: null,
        report_type: "blood",
        status: "complete",
        patient_name: name ? encrypt(name) : null,
      })
      .select("id")
      .single();
    if (error) throw error;
    ids[key] = data.id;
    await admin.from("report_parameters").insert({
      report_id: data.id,
      parameter_id: null,
      raw_name: "Hemoglobin",
      value: 13.5,
      canonical_value: 13.5,
      unit: "g/dL",
      ref_low: 13,
      ref_high: 17,
      ref_source: "printed_range",
      flag: "normal",
      quality_flags: [],
    });
    await admin.from("analyses").insert({
      report_id: data.id,
      output: {
        summary: "Seeded.",
        urgentCare: false,
        parameters: [{ canonicalName: "Hemoglobin", explanation: "", flagContext: "normal", lifestyle: { diet: [], exercise: [], other: [] } }],
        overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
        doctorDiscussionPoints: [],
        language: "en",
      },
      language: "en",
      model: "seed",
      prompt_version: "v3",
    });
  }

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await seed("named", "Kamlesh Dixit");
    await seed("nameless", null);
    await seed("long", "Kamleshwari Venkataraman Subramaniam Iyer the Third");
  });

  test.afterAll(async () => {
    for (const id of Object.values(ids)) {
      await admin.from("reports").delete().eq("id", id);
    }
  });

  function trackErrors(page: import("@playwright/test").Page): string[] {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    return errors;
  }

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`renders "Report for <name>" at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const errors = trackErrors(page);
      await page.goto(`/results/${ids.named}`);
      const el = page.getByTestId("patient-name");
      await expect(el).toBeVisible();
      await expect(el).toContainText("Report for Kamlesh Dixit");
      // Exactly one h1 (the sr-only "Your report results").
      expect(await page.locator("h1").count()).toBe(1);
      expect(errors).toEqual([]);
    });
  }

  test("a report with no name shows no patient-name element (390px)", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(`/results/${ids.nameless}`);
    await expect(page.getByTestId("results-summary")).toBeVisible();
    await expect(page.getByTestId("patient-name")).toHaveCount(0);
    // Never renders a literal "null"/"Unknown" heading.
    await expect(page.getByText(/^Report for (null|Unknown)$/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("a very long name does not cause horizontal scroll at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/results/${ids.long}`);
    await expect(page.getByTestId("patient-name")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});
