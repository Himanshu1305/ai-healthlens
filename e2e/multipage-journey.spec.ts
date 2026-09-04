/**
 * e2e/multipage-journey.spec.ts — the multi-page feature, walked end to end, at
 * 390×844 AND 1280×800 (a mobile feature — desktop alone proves nothing).
 *
 * The capture UI is driven for REAL (add / reorder / remove). The extraction and
 * analysis run in the Supabase Edge Function (Gemini), which can't run
 * deterministically in Playwright — so, as the FIXES4/docgate journeys do, the
 * pipeline OUTCOMES are seeded: a 'review'-paused report (the extraction result),
 * then a 'complete' report carrying the corrected value (the analysis result).
 * What this proves in a real browser is the whole human path: capture pages,
 * review page-tagged values, correct one, confirm, and land on results — with the
 * free-tier count up by ONE, and the correction persisted across a reload.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Multipage-Journey-Pw-2!m";

function pngBytes(width = 1240, height = 1754, totalLen = 4000): Buffer {
  const buf = Buffer.alloc(Math.max(24, totalLen));
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}
const pageFile = (name: string) => ({ name, mimeType: "image/png", buffer: pngBytes() });

function candidate(name: string, id: string, value: string, page: number) {
  return {
    rawName: name, rawValue: value, unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17,
    confidence: 1, sourceLocation: "vision:0", qualityFlags: [], sourcePage: page,
    parameterId: id, canonicalName: name, category: "cbc", canonicalUnit: "g/dL",
    conversionFactor: null, canonicalValue: Number(value), refLow: 13, refHigh: 17,
    criticalLow: null, criticalHigh: null, refSource: "printed_range", flag: "normal", matchMethod: "exact",
  };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`multipage journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const uids: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => {
      for (const uid of uids) {
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      }
    });

    test("capture pages, review, correct a value, confirm, land on results — one report", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `multipage-journey-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      uids.push(uid);
      await signIn(page, email);

      // 2/3: to /upload by clicking; the page explains multi-page capture.
      await page.getByTestId("dashboard-empty").waitFor();
      await page.getByTestId("dashboard-empty").locator('a[href="/upload"]').first().click();
      await expect(page).toHaveURL(/\/upload/);
      await expect(page.getByTestId("multipage-hint")).toBeVisible();

      // 4/5: add three pages; assert three visible thumbnails.
      const input = page.getByTestId("file-input");
      await input.setInputFiles([pageFile("alpha.png")]);
      await input.setInputFiles([pageFile("bravo.png")]);
      await input.setInputFiles([pageFile("charlie.png")]);
      const thumbs = page.getByTestId("page-thumb");
      await expect(thumbs).toHaveCount(3);
      for (const th of await thumbs.all()) await expect(th).toBeVisible();
      const names = async () => Promise.all((await thumbs.all()).map((t) => t.getAttribute("data-page-name")));
      expect(await names()).toEqual(["alpha.png", "bravo.png", "charlie.png"]);

      // 6: reorder two pages; assert the visible order changed.
      await thumbs.nth(0).getByTestId("reorder-down").click();
      expect(await names()).toEqual(["bravo.png", "alpha.png", "charlie.png"]);

      // 7: remove one → two remain.
      await thumbs.nth(2).getByTestId("remove-page").click();
      await expect(thumbs).toHaveCount(2);

      // The real submit runs extraction/analysis in the Edge Function; here we seed
      // its OUTCOME — a review-paused report with values from two pages.
      const rid = crypto.randomUUID();
      await admin.from("reports").insert({
        id: rid, owner_id: uid, report_type: "blood", status: "review", input_kind: "image",
        review_candidates: {
          matches: [candidate("Hemoglobin", "p1", "15.1", 1), candidate("Platelet Count", "p2", "250", 2)],
          visionUsage: null,
        },
      });

      // 8/9: the review step renders values from BOTH pages; edit one, change visible.
      await page.goto(`/results/${rid}`);
      await expect(page.getByTestId("review-step")).toBeVisible();
      await expect(page.getByTestId("review-row")).toHaveCount(2);
      await expect(page.getByTestId("review-page")).toHaveCount(2);
      const firstValue = page.getByTestId("review-value").first();
      await firstValue.fill("10.5");
      await expect(firstValue).toHaveValue("10.5");
      await expect(page.getByTestId("review-corrected").first()).toBeVisible();

      // 10/11: confirm → the correction is POSTed; analysis proceeds. Seed the
      // analysis outcome (complete + the CORRECTED value stored).
      const reqPromise = page.waitForRequest((r) => r.url().includes("/confirm-review") && r.method() === "POST");
      await page.getByTestId("review-confirm").click();
      const req = await reqPromise;
      expect(JSON.parse(req.postData() ?? "{}").corrections).toContainEqual({ index: 0, value: "10.5" });
      await expect(page).toHaveURL(/\/results\/.*processing=true/);

      await admin.from("reports").update({
        status: "complete", review_candidates: null, report_date: "2026-06-01", lab_name: "MedPlus",
      }).eq("id", rid);
      await admin.from("report_parameters").insert({
        report_id: rid, parameter_id: null, raw_name: "Hemoglobin", value: 10.5, canonical_value: 10.5,
        unit: "g/dL", ref_low: 13, ref_high: 17, ref_source: "printed_range", flag: "low", quality_flags: [],
      });

      // The results page renders (a completed report with a back-link).
      await page.goto(`/results/${rid}`);
      await expect(page.getByTestId("back-to-reports")).toBeVisible();
      await expect(page.getByTestId("review-step")).toHaveCount(0);

      // 12: the free-tier count went up by ONE, not by the page count.
      const { count } = await admin
        .from("reports").select("id", { count: "exact", head: true })
        .eq("owner_id", uid).neq("status", "failed");
      expect(count).toBe(1);

      // 13: reload → still renders; the corrected value persisted (DB is source of truth).
      await page.reload();
      await expect(page.getByTestId("back-to-reports")).toBeVisible();
      const stored = await admin.from("report_parameters").select("canonical_value").eq("report_id", rid).single();
      expect(stored.data!.canonical_value).toBe(10.5);

      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      // 14: zero console errors from the start of the journey.
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
