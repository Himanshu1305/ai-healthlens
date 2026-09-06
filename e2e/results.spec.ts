import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MOCK_REPORT_PARAMETERS, MOCK_DOCTOR_QUESTIONS } from "../fixtures/mock-report";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)

test.describe("results page (mobile 390x844)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs a fully-processed, plan-gated report (summary/flags/questions render only for an owned, paid analysis)");

  let admin: SupabaseClient;
  const ids: Record<string, string> = {};

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    for (const status of ["complete", "queued", "failed"] as const) {
      const { data, error } = await admin
        .from("reports")
        .insert({ owner_id: null, report_type: "blood", status })
        .select("id")
        .single();
      if (error) throw error;
      ids[status] = data.id;
    }

    // Day 4: the results page reads REAL DB data (no more mock import). Seed the
    // complete report's parameters + analysis so the page renders like before.
    // Resolve real dictionary ids so matched rows enrich (direction chip +
    // "Learn about" link) — enrichment is gated on parameter_id (Phase 4.4).
    const { data: dictParams } = await admin
      .from("parameters")
      .select("id, display_name");
    const idByName = new Map(
      (dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]),
    );
    const rows = MOCK_REPORT_PARAMETERS.map((p) => ({
      report_id: ids.complete,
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
    }));
    await admin.from("report_parameters").insert(rows);
    await admin.from("analyses").insert({
      report_id: ids.complete,
      output: {
        summary: "Seeded analysis for e2e.",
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
      language: "en",
      model: "seed",
      prompt_version: "v1",
    });
  });

  test.afterAll(async () => {
    for (const id of Object.values(ids)) {
      await admin.from("reports").delete().eq("id", id);
    }
  });

  test("complete report leads with disclaimer, then summary, then questions", async ({ page }) => {
    await page.goto(`/results/${ids.complete}`);

    await expect(page.getByTestId("medical-disclaimer").first()).toBeVisible();

    const summary = page.getByTestId("results-summary");
    await expect(summary).toBeVisible();
    // BUG 7: the headline leads with how many are OUTSIDE the range. The mock has
    // 3 outside of 14 (LDL above; B12 borderline + 1 low = 2 below).
    await expect(page.getByTestId("summary-headline")).toContainText("3 of 14");
    await expect(page.getByTestId("summary-headline")).toContainText("outside");

    await expect(page.getByTestId("doctor-questions")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Questions to bring to your doctor/i }),
    ).toBeVisible();
  });

  test("no red (critical) token when there are no critical flags", async ({ page }) => {
    await page.goto(`/results/${ids.complete}`);
    await expect(page.getByTestId("results-summary")).toBeVisible();
    expect(await page.locator('[class*="status-critical"]').count()).toBe(0);
  });

  test("attention-worthy cards render before normal ones", async ({ page }) => {
    await page.goto(`/results/${ids.complete}`);
    const firstCardFlag = await page
      .locator("[data-flag]")
      .first()
      .getAttribute("data-flag");
    expect(firstCardFlag).not.toBe("normal");
  });

  test("save-results banner shows for anon and is dismissible", async ({ page }) => {
    await page.goto(`/results/${ids.complete}`);
    const banner = page.getByTestId("save-banner");
    await expect(banner).toBeVisible();
    await page.getByTestId("save-banner-dismiss").click();
    await expect(banner).toHaveCount(0);
  });

  test("queued report shows the processing screen", async ({ page }) => {
    await page.goto(`/results/${ids.queued}?processing=true`);
    await expect(page.getByTestId("processing-screen")).toBeVisible();
  });

  test("failed report shows a calm error, not a crash", async ({ page }) => {
    await page.goto(`/results/${ids.failed}`);
    await expect(
      page.getByRole("heading", { name: /couldn't complete this report/i }),
    ).toBeVisible();
  });

  test("non-normal cards link to parameter pages", async ({ page }) => {
    await page.goto(`/results/${ids.complete}`);
    const links = page.getByTestId("learn-about-link");
    expect(await links.count()).toBeGreaterThanOrEqual(1);
    const href = await links.first().getAttribute("href");
    expect(href).toMatch(/^\/parameters\//);
  });

  test("Related reading section present with article links (no identifiers)", async ({ page }) => {
    await page.goto(`/results/${ids.complete}`);
    // Redesign Phase 5: related reading lives in the "What this means overall" tab.
    await page.getByTestId("tab-overall").click();
    const section = page.getByTestId("related-reading");
    await expect(section).toBeVisible();
    const link = section.getByRole("link").first();
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^\/learn\//);
    expect(href).not.toContain("?");
  });
});
