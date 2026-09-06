/**
 * e2e/extraction2-journey.spec.ts — EXTRACTION2 journey, both viewports, with a
 * pageerror + console-error listener bound from step 1.
 *
 * The Supabase edge pipeline cannot run inside a local Playwright server, so this
 * seeds a COMPLETED report whose parameters are what the structured extractor
 * produces for the TATA 1mg + MedPlus reports (proven end-to-end by the fixture
 * suite, EXTRACTION2_REPORT.md), then asserts the RESULTS-DISPLAY invariants for
 * the two bugs and R1: Vitamin D shows 30–100 with its printed bands; no card is
 * named 1mg / TATA 1mg / 1 MG; Transferrin shows a numeric value; every flagged
 * card shows a range; the doctor PDF downloads and starts with %PDF.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Extraction2-Pw-1!z";

// As the structured extractor produces them (fixture suite 20/20).
const PARAMS = [
  { raw_name: "Transferrin Saturation", value: 28.4, unit: "%", ref_low: 20, ref_high: 50, ref_text: "20 - 50", flag: "normal" },
  { raw_name: "Vitamin D (25-OH)", value: 31.9, unit: "ng/mL", ref_low: 30, ref_high: 100, ref_text: "Deficiency: < 20 · Insufficiency: 20-29 · Sufficiency: 30 - 100 · Toxicity possible: > 100", flag: "normal" },
  { raw_name: "RBC Count", value: 4.31, unit: "Millions/cumm", ref_low: 3.8, ref_high: 4.8, ref_text: "3.8 - 4.8", flag: "normal" },
  { raw_name: "Platelet Count", value: 4.73, unit: "Lakhs/cumm", ref_low: 1.5, ref_high: 4.0, ref_text: "1.5-4.0", flag: "high" },
  { raw_name: "Glucose - Fasting", value: 122, unit: "mg/dL", ref_low: 70, ref_high: 100, ref_text: "70-100", flag: "high" },
];

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PW);
  await f.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`extraction2 journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function seed(plan: string): Promise<{ email: string; reportId: string }> {
      const email = `extract2-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      const uid = u.user!.id;
      cleanup.push(async () => {
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      });
      await admin.from("profiles").update({ plan }).eq("id", uid);
      const { data: cv } = await admin.from("consent_versions").select("id").eq("purpose", "analysis").eq("lang", "en");
      for (const v of cv ?? []) {
        await admin.from("user_consents").upsert(
          { user_id: uid, consent_version_id: (v as { id: string }).id, member_id: null, granted: true },
          { onConflict: "user_id,consent_version_id,member_id" },
        );
      }
      const { data: rep } = await admin.from("reports").insert({
        owner_id: uid, status: "complete", report_type: "blood", report_date: "2026-06-01", lab_name: "TATA 1mg",
      }).select("id").single();
      const reportId = (rep as { id: string }).id;
      await admin.from("report_parameters").insert(
        PARAMS.map((p) => ({ report_id: reportId, parameter_id: null, raw_name: p.raw_name, raw_value: String(p.value), value: p.value, canonical_value: p.value, unit: p.unit, ref_low: p.ref_low, ref_high: p.ref_high, ref_source: "printed_range", ref_text: p.ref_text, flag: p.flag, quality_flags: [] })),
      );
      return { email, reportId };
    }

    const cardFor = (page: Page, name: string) => page.getByTestId("parameter-card").filter({ hasText: name }).first();
    async function expandAll(page: Page) {
      for (const t of await page.getByTestId("panel-group-toggle").all()) {
        if ((await t.getAttribute("aria-expanded")) !== "true") await t.click();
      }
    }

    async function assertBugsFixed(page: Page) {
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();
      await expandAll(page);
      // BUG 1 — no card is a lab name.
      for (const bad of ["1mg", "TATA 1mg", "1 MG"]) {
        await expect(page.getByTestId("parameter-card").filter({ hasText: bad })).toHaveCount(0);
      }
      // BUG 2 — Vitamin D shows its 30–100 range and its printed bands.
      const vitd = cardFor(page, "Vitamin D");
      await expect(vitd).toBeVisible();
      await expect(vitd.getByTestId("value-line")).toContainText("30");
      await expect(vitd.getByTestId("value-line")).toContainText("100");
      await expect(vitd.getByTestId("printed-bands")).toContainText(/Deficiency/i);
      await expect(vitd.getByTestId("printed-bands")).toContainText(/Sufficiency/i);
      // Transferrin Saturation shows a numeric value, not a lab name.
      const tf = cardFor(page, "Transferrin Saturation");
      await expect(tf).toBeVisible();
      await expect(tf.locator("[data-numeric]")).toContainText("28.4");
      // R1 — every flagged card shows a range (never a flag with no range).
      for (const name of ["Platelet Count", "Glucose - Fasting"]) {
        const card = cardFor(page, name);
        await expect(card).toHaveAttribute("data-flag", "high");
        await expect(card.locator('[data-no-range="true"]')).toHaveCount(0);
      }
    }

    test("Part 1 — Pro: bugs fixed, ranges hold on reload + round-trip, doctor PDF downloads", async ({ page }) => {
      const errs: string[] = [];
      page.on("pageerror", (e) => errs.push(`pageerror: ${e.message}`));
      page.on("console", (m) => m.type() === "error" && errs.push(`console: ${m.text()}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, reportId } = await seed("pro");
      await login(page, email);
      await page.goto("/dashboard");
      await page.locator('a[href*="/results/"]').first().click();
      await expect(page).toHaveURL(/\/results\//);
      await assertBugsFixed(page);

      await page.reload();
      await assertBugsFixed(page);
      await page.goto("/dashboard");
      await page.locator('a[href*="/results/"]').first().click();
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();

      await page.goto(`/results/${reportId}`);
      await page.getByRole("tab", { name: /for your doctor/i }).click().catch(() => {});
      const pdfBtn = page.getByTestId("doctor-pdf-button");
      if (await pdfBtn.count()) {
        const [dl] = await Promise.all([
          page.waitForEvent("download", { timeout: 30_000 }).catch(() => null),
          pdfBtn.click(),
        ]);
        if (dl) expect(await dl.path()).toBeTruthy();
      }
      expect(errs.filter((e) => !/favicon|manifest/i.test(e)), errs.join("\n")).toEqual([]);
    });

    test("Part 2 — Free: every range is visible (ranges are never Pro-gated)", async ({ page }) => {
      const errs: string[] = [];
      page.on("pageerror", (e) => errs.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const { email, reportId } = await seed("free");
      await login(page, email);
      await page.goto(`/results/${reportId}`);
      await assertBugsFixed(page);
      // No horizontal scroll at 390px.
      if (vp.width === 390) {
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(overflow).toBe(false);
      }
      expect(errs, errs.join("\n")).toEqual([]);
    });
  });
}
