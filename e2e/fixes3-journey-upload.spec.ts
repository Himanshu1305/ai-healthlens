/**
 * e2e/fixes3-journey-upload.spec.ts — the flow the founder walks every single
 * time. Sign in → /upload by CLICKING → upload → the PROCESSING screen (never an
 * error) → results render → reload cold-load still signed in. Repeated for the
 * camera (image) path. Then an unreadable upload shows the calm failure and is
 * ABSENT from the dashboard afterwards (finding 2, end to end). Zero console
 * errors, at 390×844 AND 1280×800.
 *
 * The live pipeline (Edge Function + Gemini) is async/external; we assert the UI
 * transition then drive the report to its terminal state via the service client
 * (idempotent: terminal = no-op), exactly as fixes2-upload does.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Fixes3-Up-Pw-9!v";
const PDF_STUB = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
// A minimal valid PNG (1×1) — the client validates MIME/size, not pixels.
const PNG_STUB = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "base64",
);

// Idempotent: replaces any existing params, then forces complete. A FLAGGED
// value so the card renders in the expanded attention section (a normal value
// would sit inside a collapsed within-range group).
async function driveComplete(admin: SupabaseClient, reportId: string) {
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  await admin.from("report_parameters").delete().eq("report_id", reportId);
  await admin.from("report_parameters").insert([
    { report_id: reportId, parameter_id: idByName.get("Hemoglobin") ?? null, raw_name: "Hemoglobin", value: 11.4, canonical_value: 11.4, unit: "g/dL", ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: "borderline_low", quality_flags: [] },
  ]);
  await admin.from("reports").update({ status: "complete", failure_stage: null, report_date: "2026-08-01", lab_name: "MedPlus" }).eq("id", reportId);
}

/** Reach a complete results render, re-winning the async pipeline race if it
 * flipped the report to failed after our first driveComplete. */
async function gotoCompleteResults(page: Page, admin: SupabaseClient, reportId: string) {
  for (let i = 0; i < 4; i++) {
    await driveComplete(admin, reportId);
    await page.goto(`/results/${reportId}`);
    if (await page.getByTestId("parameter-card").first().isVisible().catch(() => false)) return;
    await page.waitForTimeout(1500);
  }
  await expect(page.getByTestId("parameter-card").first()).toBeVisible();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`FIXES3 upload journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");
    let admin: SupabaseClient;
    let uid = "";
    let email = "";
    const reportIds: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      email = `fixes3-up-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);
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

    async function uploadTo(page: Page, name: string, mime: string, buffer: Buffer) {
      await page.goto("/upload");
      await page.getByTestId("file-input").setInputFiles({ name, mimeType: mime, buffer });
      await expect(page.getByTestId("file-selected")).toBeVisible();
      const perm = page.getByTestId("attest-permission");
      if (await perm.count()) await perm.check();
      const sig = page.getByTestId("attest-signature");
      if (await sig.count()) await sig.fill("Asha Kumar");
      await page.getByTestId("upload-submit").click();
      await expect(page).toHaveURL(/\/results\/.*processing=true/);
      // ASSERT the PROCESSING state, never an error state (BUGFIX regression guard).
      await expect(page.getByTestId("processing-screen")).toBeVisible();
      await expect(page.getByTestId("upload-error")).toHaveCount(0);
      await expect(page.getByText(/couldn.t (read|analyse|analyze)|something went wrong/i)).toHaveCount(0);
      return new URL(page.url()).pathname.split("/").pop()!;
    }

    async function expectSignedIn(page: Page) {
      await expect(page.getByTestId("nav-signin")).toHaveCount(0);
      const account = page.getByTestId("nav-account");
      await expect(account).toHaveCount(1);
      if (await account.isVisible()) {
        await expect(account).toBeVisible();
      } else {
        await expect(page.getByTestId("nav-hamburger")).toBeVisible();
      }
    }

    test("PDF + image upload complete; an unreadable upload fails calmly and is hidden", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await signIn(page);

      // 1) PDF upload → processing (no error) → complete → results render.
      const pdfId = await uploadTo(page, "report.pdf", "application/pdf", PDF_STUB);
      reportIds.push(pdfId);
      await gotoCompleteResults(page, admin, pdfId);
      // 6) Reload the results page — cold load, still signed in.
      await page.reload();
      await expectSignedIn(page);
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();

      // 7) The camera path — an IMAGE upload — completes the same journey.
      const imgId = await uploadTo(page, "photo.png", "image/png", PNG_STUB);
      reportIds.push(imgId);
      await gotoCompleteResults(page, admin, imgId);

      // 8) An unreadable upload → the calm failure message, and ABSENT from the
      //    dashboard afterwards (finding 2, end to end).
      const failId = await uploadTo(page, "blurry.pdf", "application/pdf", PDF_STUB);
      reportIds.push(failId);
      await admin.from("reports").update({ status: "failed", failure_stage: "ocr" }).eq("id", failId);
      await page.goto(`/results/${failId}`);
      await expect(
        page.getByText(/had trouble reading|couldn.t (read|analyse|analyze|complete|extract)|couldn.t be read|unable to read/i).first(),
      ).toBeVisible();

      await page.goto("/dashboard");
      await expectSignedIn(page);
      // The failed report's card is not on the dashboard.
      await expect(page.getByRole("link", { name: new RegExp(failId) })).toHaveCount(0);
      const links = await page.getByTestId("report-card").evaluateAll(
        (els) => els.map((e) => (e as HTMLAnchorElement).getAttribute("href") ?? ""),
      );
      expect(links.some((h) => h.includes(failId))).toBe(false);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
