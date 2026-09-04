/**
 * e2e/fixes3-journey-free.spec.ts — the mandatory FIXES3 free journey. The gating
 * line holds AND the paywall works: a free user is signed-in in the header, can
 * upload, sees every value/unit/range/flag/one-liner UNBLURRED, sees interpretation
 * locked, and at the 2-report limit hits the PLAN-limit gate (not the rate-limit,
 * not a generic error). A critical value is never hidden. Zero console errors, at
 * 390×844 AND 1280×800.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes3-Free-Pw-9!v";
const PDF_STUB = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");

async function completeRows(admin: SupabaseClient, reportId: string) {
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  await admin.from("report_parameters").insert([
    { report_id: reportId, parameter_id: idByName.get("Hemoglobin") ?? null, raw_name: "Hemoglobin", value: 11.4, canonical_value: 11.4, unit: "g/dL", ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: "borderline_low", quality_flags: [] },
    { report_id: reportId, parameter_id: idByName.get("Potassium") ?? null, raw_name: "Potassium", value: 6.9, canonical_value: 6.9, unit: "mmol/L", ref_low: 3.5, ref_high: 5.1, ref_source: "printed_range", flag: "critical_high", quality_flags: [] },
  ]);
  await admin.from("reports").update({ status: "complete", report_date: "2026-08-01", lab_name: "MedPlus" }).eq("id", reportId);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`FIXES3 free journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let uid = "";
    let email = "";
    const reportIds: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      email = `fixes3-free-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      await admin.from("profiles").update({ plan: "free" }).eq("id", uid);
    });

    test.afterAll(async () => {
      for (const rid of reportIds) {
        await admin.from("report_parameters").delete().eq("report_id", rid);
        await admin.from("reports").delete().eq("id", rid);
      }
      if (uid) await admin.auth.admin.deleteUser(uid);
    });

    async function signIn(page: Page) {
      await page.goto("/login?next=%2Fdashboard");
      const form = page.getByTestId("password-form");
      await form.locator('input[name="email"]').fill(email);
      await form.locator('input[name="password"]').fill(PASSWORD);
      await form.getByRole("button", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/dashboard/);
    }

    test("gating holds; a critical value is never hidden; the plan gate fires", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Finding 1 applies to free users too — the header shows signed-in.
      await signIn(page);
      await expect(page.getByTestId("nav-signin")).toHaveCount(0);
      const account = page.getByTestId("nav-account");
      await expect(account).toHaveCount(1);
      if (await account.isVisible()) {
        await expect(account).toBeVisible();
      } else {
        await expect(page.getByTestId("nav-hamburger")).toBeVisible();
      }

      // Upload report 1 by clicking through /upload — processing, NEVER an error.
      await page.getByRole("link", { name: /analyse|analyze|upload|add (another )?report/i }).first().click();
      await expect(page).toHaveURL(/\/upload/);
      await page.getByTestId("file-input").setInputFiles({ name: "r1.pdf", mimeType: "application/pdf", buffer: PDF_STUB });
      await expect(page.getByTestId("file-selected")).toBeVisible();
      const perm = page.getByTestId("attest-permission");
      if (await perm.count()) await perm.check();
      const sig = page.getByTestId("attest-signature");
      if (await sig.count()) await sig.fill("Asha Kumar");
      await page.getByTestId("upload-submit").click();
      await expect(page).toHaveURL(/\/results\/.*processing=true/);
      await expect(page.getByTestId("processing-screen")).toBeVisible();
      await expect(page.getByTestId("upload-error")).toHaveCount(0);

      const r1 = new URL(page.url()).pathname.split("/").pop()!;
      reportIds.push(r1);
      await completeRows(admin, r1);

      // Open results: every value/ValueLine/one-liner is VISIBLE (never blurred).
      await page.goto(`/results/${r1}`);
      const cards = page.getByTestId("parameter-card");
      const n = await cards.count();
      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        await expect(cards.nth(i).locator("[data-numeric]")).toBeVisible();
        await expect(cards.nth(i).getByTestId("value-line")).toBeVisible();
        await expect(cards.nth(i).getByTestId("param-oneliner")).toBeVisible();
      }
      // A critical value + its urgent message are visible/unblurred (S1/S5).
      await expect(page.getByTestId("critical-section")).toBeVisible();
      await expect(page.getByTestId("urgent-callout")).toBeVisible();
      // No value/flag ever sits inside a locked section.
      expect(await page.locator('[data-locked="true"] [data-numeric]').count()).toBe(0);
      // Interpretation IS locked for a free user.
      await expect(page.getByTestId("report-summary-lock")).toBeVisible();

      // Reach the 2-report free limit: a second complete report. Insert it
      // directly as `complete` (NOT `queued`) so it never fires the pipeline
      // webhook — otherwise the async Edge Function could flip it to `failed`
      // after completeRows, dropping the user below the limit (a flaky gate).
      const r2 = crypto.randomUUID();
      reportIds.push(r2);
      await admin.from("reports").insert({ id: r2, owner_id: uid, report_type: "blood", status: "complete", report_date: "2026-05-01", lab_name: "MedPlus" });
      await completeRows(admin, r2);

      // Attempt report 3 → the PLAN-limit gate (finding: not rate-limit, not a
      // generic error). The upload page pre-checks the count and shows the gate.
      // Re-affirm r1 complete first: its real-pipeline run could have flipped it
      // to failed after our driveComplete, which would drop the user below the
      // 2-report limit and hide the gate (a flaky failure).
      await admin.from("reports").update({ status: "complete", failure_stage: null }).eq("id", r1);
      await page.goto("/upload");
      await expect(page.getByTestId("upload-gated")).toBeVisible();
      await expect(page.getByTestId("upload-form")).toHaveCount(0);
      const gateText = await page.getByTestId("upload-gated").innerText();
      expect(gateText).toMatch(/limit|upgrade|plan|2 (free )?reports/i);
      expect(gateText).not.toMatch(/too many|try again in|seconds|rate/i); // not the 429

      // The 402 is asserted at the API too: a direct upload returns the plan code.
      const resp = await page.request.post("/api/reports", {
        multipart: { file: { name: "r3.pdf", mimeType: "application/pdf", buffer: PDF_STUB } },
      });
      expect(resp.status()).toBe(402);
      const bodyJson = await resp.json().catch(() => ({}));
      expect(bodyJson.error).toBe("report_limit_reached");

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
