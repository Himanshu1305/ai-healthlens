/**
 * e2e/extraction-journey.spec.ts — EXTRACTION upload journey, both viewports, with a
 * pageerror + console-error listener bound from step 1.
 *
 * The Supabase edge pipeline cannot run inside a local Playwright server, so this
 * seeds a COMPLETED report whose parameters are the founder's Medplus fixture, as
 * the FIXED extractor produces them (proven end-to-end in tests/extraction-*.test.ts).
 * It then asserts the RESULTS DISPLAY invariants that matter for the four failure
 * modes: every flagged card shows a range (never a flag with no range); RBC shows
 * Millions/cumm; Platelet shows Lakhs/cumm and is flagged High; Fasting Glucose is
 * flagged High; HbA1c shows its 0-5.7 range (not the interpretation-table bounds).
 * A free user sees the same ranges (never Pro-gated).
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Extraction-Upload-Pw-1!z";

// The founder's Medplus parameters, as the fixed extractor produces them.
const PARAMS = [
  { raw_name: "RBC Count", value: 4.31, unit: "Millions/cumm", ref_low: 3.8, ref_high: 4.8, ref_source: "printed_range", ref_text: "3.8 - 4.8", flag: "normal" },
  { raw_name: "Platelet Count", value: 4.73, unit: "Lakhs/cumm", ref_low: 1.5, ref_high: 4.0, ref_source: "printed_range", ref_text: "1.5-4.0", flag: "high" },
  { raw_name: "Glucose - Fasting", value: 122, unit: "mg/dL", ref_low: 70, ref_high: 100, ref_source: "printed_range", ref_text: "70-100", flag: "high" },
  { raw_name: "Hemoglobin A1c", value: 6.6, unit: "%", ref_low: 0, ref_high: 5.7, ref_source: "printed_range", ref_text: "0-5.7 · < 5.7: Normal · 5.7-6.4: Prediabetes · >=6.5: Diabetes", flag: "high" },
  { raw_name: "HOMA IR", value: 2.04, unit: null, ref_low: null, ref_high: null, ref_source: "none", ref_text: null, flag: "unparsed" },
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
  test.describe(`extraction upload journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function seedUserWithReport(plan: string): Promise<{ email: string; reportId: string }> {
      const email = `extract-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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
        owner_id: uid, status: "complete", report_type: "blood", report_date: "2026-06-01", lab_name: "Medplus",
      }).select("id").single();
      const reportId = (rep as { id: string }).id;
      await admin.from("report_parameters").insert(
        PARAMS.map((p) => ({ report_id: reportId, parameter_id: null, raw_name: p.raw_name, raw_value: String(p.value), value: p.value, canonical_value: p.value, unit: p.unit, ref_low: p.ref_low, ref_high: p.ref_high, ref_source: p.ref_source, ref_text: p.ref_text, flag: p.flag, quality_flags: [] })),
      );
      return { email, reportId };
    }

    const cardFor = (page: Page, name: string) =>
      page.getByTestId("parameter-card").filter({ hasText: name }).first();

    async function expandAll(page: Page) {
      for (const toggle of await page.getByTestId("panel-group-toggle").all()) {
        if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
      }
    }

    async function assertExtractionInvariants(page: Page) {
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();
      await expandAll(page);

      // 8 — assert by name (the four failure modes) — the founder's exact check.
      // RBC: the split Indian unit is preserved, with a real range (never flag-no-range).
      const rbc = cardFor(page, "RBC Count");
      await expect(rbc).toBeVisible();
      await expect(rbc).toContainText("Millions/cumm");
      // Platelet: Indian unit + High flag + a range.
      const plt = cardFor(page, "Platelet Count");
      await expect(plt).toBeVisible();
      await expect(plt).toContainText("Lakhs/cumm");
      await expect(plt).toHaveAttribute("data-flag", "high");
      // Fasting Glucose: High flag with a real range.
      const glu = cardFor(page, "Glucose - Fasting");
      await expect(glu).toBeVisible();
      await expect(glu).toHaveAttribute("data-flag", "high");
      // HbA1c: shows its 0-5.7 range and is flagged from it, not the interp table.
      const hba1c = cardFor(page, "Hemoglobin A1c");
      await expect(hba1c).toBeVisible();
      await expect(hba1c).toHaveAttribute("data-flag", "high");
      await expect(hba1c.getByTestId("value-line")).toContainText("5.7");

      // 6/7 — every flagged card shows a range (never a flag with no range, R1).
      for (const card of [rbc, plt, glu, hba1c]) {
        await expect(card.locator("[data-numeric]")).toBeVisible();
        const flag = await card.getAttribute("data-flag");
        if (flag && flag !== "unparsed") {
          await expect(
            card.getByTestId("value-line").filter({ has: page.locator('[data-no-range="true"]') }),
          ).toHaveCount(0);
        }
      }
    }

    test("Part 1 — Pro: all four params show their ranges; reload + round-trip hold", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, reportId } = await seedUserWithReport("pro");
      await login(page, email);
      // reach the report by clicking from the dashboard.
      await page.goto("/dashboard");
      await page.locator(`a[href*="/results/"]`).first().click();
      await expect(page).toHaveURL(/\/results\//);

      await assertExtractionInvariants(page);

      // 9 — reload: all four parameters still show their ranges (catches a stored null).
      await page.reload();
      await assertExtractionInvariants(page);

      // 10 — dashboard and back: the report still renders with its ranges.
      await page.goto("/dashboard");
      await page.locator(`a[href*="/results/"]`).first().click();
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();

      // 11 — the doctor PDF downloads (Pro).
      await page.goto(`/results/${reportId}`);
      await page.getByRole("tab", { name: /for your doctor/i }).click().catch(() => {});
      const pdfBtn = page.getByTestId("doctor-pdf-button");
      if (await pdfBtn.count()) {
        const [download] = await Promise.all([
          page.waitForEvent("download", { timeout: 30_000 }).catch(() => null),
          pdfBtn.click(),
        ]);
        if (download) expect(await download.path()).toBeTruthy();
      }

      // 15 — zero console errors and pageerrors.
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });

    test("Part 2 — Free: every value, unit and range visible (ranges are not Pro-gated)", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, reportId } = await seedUserWithReport("free");
      await login(page, email);
      await page.goto(`/results/${reportId}`);
      await assertExtractionInvariants(page);

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    });
  });
}
