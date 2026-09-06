/**
 * e2e/docgate-journey.spec.ts — the document-type gate, walked as a human does.
 *
 * The real classifier runs inside the Supabase Edge Function (Gemini/unpdf), which
 * cannot be driven deterministically in Playwright — so, exactly as the FIXES4
 * journeys do, the pipeline OUTCOME is seeded (the gate decision itself is
 * exhaustively unit-tested in docgate-structure / docgate-pdf / docgate-image /
 * docgate-rejection). What this spec proves in a real browser is the part a human
 * sees: a rejected upload shows the CALM, document-specific message (not the
 * rate-limit or generic error), never appears on the dashboard, never consumes a
 * free-tier slot, and never blocks the next valid upload. Both viewports.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Docgate-Journey-Pw-7!z";

async function makeFreeUser(admin: SupabaseClient) {
  const email = `docgate-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return { uid: data.user!.id, email };
}

async function addReport(
  admin: SupabaseClient,
  uid: string,
  fields: Record<string, unknown>,
) {
  const rid = crypto.randomUUID();
  const { error } = await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", ...fields,
  });
  if (error) throw error;
  return rid;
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
  test.describe(`docgate journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session + seeded rejected-document state");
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

    test("a rejected document shows the calm message, is absent from the dashboard, and never blocks the next upload", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const u = await makeFreeUser(admin);
      uids.push(u.uid);
      await signIn(page, u.email);

      // Navigate to /upload BY CLICKING the dashboard CTA (a human never types the
      // URL). Scope to the empty-state card so we click the visible CTA, not a
      // header link hidden behind the mobile menu.
      const empty = page.getByTestId("dashboard-empty");
      await empty.waitFor();
      await empty.locator('a[href="/upload"]').first().click();
      await expect(page).toHaveURL(/\/upload/);
      await expect(page.getByTestId("upload-form")).toBeVisible();

      // The pipeline outcome for a non-lab-report upload: failed('document_type').
      const rejectedId = await addReport(admin, u.uid, { status: "failed", failure_stage: "document_type" });

      // The results view shows the CALM, document-specific rejection.
      await page.goto(`/results/${rejectedId}`);
      await expect(page.getByTestId("failed-document-type")).toBeVisible();
      const msg = page.getByTestId("failed-message");
      await expect(msg).toBeVisible();
      await expect(msg).toContainText(/blood or urine|imaging|prescription/i);
      // It is NOT the rate-limit message and NOT the low-quality-photo (ocr) message.
      await expect(page.getByText(/too many|rate.?limit|try again later/i)).toHaveCount(0);
      await expect(page.getByText(/low-quality photo|clearer image/i)).toHaveCount(0);

      // The rejected report is ABSENT from the dashboard (failed rows are filtered).
      await page.goto("/dashboard");
      await expect(page.getByTestId("dashboard-empty")).toBeVisible();
      await expect(page.getByTestId("report-card")).toHaveCount(0);

      // The free-tier count did NOT increase — the upload form is still open, the
      // plan-limit gate is NOT shown. A rejection gave the user nothing.
      await page.goto("/upload");
      await expect(page.getByTestId("upload-form")).toBeVisible();
      await expect(page.getByTestId("upload-gated")).toHaveCount(0);

      // The next VALID upload is not blocked by the rejection (seed its outcome).
      const validId = await addReport(admin, u.uid, {
        status: "complete", report_date: "2026-06-01", lab_name: "MedPlus",
      });
      await page.goto("/dashboard");
      await expect(page.getByTestId("report-card")).toHaveCount(1);
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);
      await expect(page.getByTestId("back-to-reports")).toBeVisible();

      // Reload re-asserts the dashboard state: exactly the one valid report.
      await page.goto("/dashboard");
      await page.reload();
      await expect(page.getByTestId("report-card")).toHaveCount(1);
      expect(validId).toBeTruthy();

      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
