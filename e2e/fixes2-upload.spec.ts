/**
 * e2e/fixes2-upload.spec.ts — FIXES2 mandatory UPLOAD journey. This is the flow the
 * founder walks every time and it has never had an end-to-end spec: sign in, go to
 * /upload by CLICKING, attach a fixture, submit, and confirm the processing screen
 * appears and NEVER an error state, then that a completed report renders results.
 *
 * The live pipeline (deployed Edge Function + Gemini) is asynchronous and external.
 * To keep this deterministic we assert the UI transition (upload → processing, no
 * error), then drive the report to `complete` via the service client — the exact
 * shape the pipeline stores — and assert the results page renders. What this spec
 * CANNOT assert (stated in the report): the live Edge Function's own completion,
 * which depends on Gemini and is verified separately by the pipeline unit tests.
 */
import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes2-Upload-Pw-9!v";
// A tiny buffer with a PDF mime — the client validates MIME/size, not structure.
const PDF_STUB = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");

test.describe("FIXES2 upload journey", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `fixes2-upload-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);
  });

  test.afterAll(async () => {
    if (reportId) {
      await admin.from("report_parameters").delete().eq("report_id", reportId);
      await admin.from("reports").delete().eq("id", reportId);
    }
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  test("sign in → click to /upload → upload → processing (no error) → results", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    await page.setViewportSize({ width: 390, height: 844 });

    // Sign in.
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Go to /upload by CLICKING (the primary CTA), not by goto.
    await page.getByRole("link", { name: /analyse|analyze|upload|add (another )?report/i }).first().click();
    await expect(page).toHaveURL(/\/upload/);

    // Attach a fixture and complete the attestation.
    await page.getByTestId("file-input").setInputFiles({
      name: "report.pdf",
      mimeType: "application/pdf",
      buffer: PDF_STUB,
    });
    await expect(page.getByTestId("file-selected")).toBeVisible();
    const permission = page.getByTestId("attest-permission");
    if (await permission.count()) await permission.check();
    const signature = page.getByTestId("attest-signature");
    if (await signature.count()) await signature.fill("Asha Kumar");

    // Submit → the processing screen appears, and NEVER an error/failed state.
    await page.getByTestId("upload-submit").click();
    await expect(page).toHaveURL(/\/results\/.*processing=true/);
    await expect(page.getByTestId("processing-screen")).toBeVisible();
    await expect(page.getByTestId("upload-error")).toHaveCount(0);
    await expect(page.getByText(/couldn.t (read|analyse|analyze)|something went wrong/i)).toHaveCount(0);

    // Capture the new report id from the URL.
    reportId = new URL(page.url()).pathname.split("/").pop()!;
    expect(reportId).toBeTruthy();

    // Drive it to complete via the service client (the pipeline's stored shape),
    // winning the race with the async Edge Function (idempotent: terminal = no-op).
    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map((dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
    await admin.from("report_parameters").insert([
      {
        report_id: reportId,
        parameter_id: idByName.get("Hemoglobin") ?? null,
        raw_name: "Hemoglobin",
        value: 11.4,
        canonical_value: 11.4,
        unit: "g/dL",
        ref_low: 12,
        ref_high: 15,
        ref_source: "printed_range",
        flag: "borderline_low",
        quality_flags: [],
      },
    ]);
    await admin.from("reports").update({ status: "complete", report_date: "2026-08-01", lab_name: "MedPlus" }).eq("id", reportId);

    // The processing screen polls and redirects to results; assert it renders.
    await page.goto(`/results/${reportId}`);
    await expect(page.getByTestId("parameter-card").first()).toBeVisible();
    await expect(page.getByTestId("parameter-card").first().locator("[data-numeric]")).toBeVisible();

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
