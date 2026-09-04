/**
 * e2e/fixes4-upload-journey.spec.ts — findings H and the free-tier 402 gate.
 *
 * The real Gemini/DocAI pipeline cannot run in e2e (DocAI is IAM-gated), so the
 * states are driven by seeding rows — exactly what the finding-H fix is about:
 * a report the user owns must render the PROCESSING screen (never the false
 * "We couldn't load this report") while the session/row settles, then results
 * once complete. Then: a free user AT the 2-report limit sees the plan-limit 402
 * gate — not a rate-limit message, not a generic error — and it survives a reload.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes4-Upload-Pw-6!w";

async function makeFreeUser(admin: SupabaseClient) {
  const email = `fixes4-upload-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return { uid: data.user!.id, email };
}

async function addReport(admin: SupabaseClient, uid: string, status: string) {
  const rid = crypto.randomUUID();
  const { error } = await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status,
    ...(status === "complete" ? { report_date: "2026-06-01", lab_name: "MedPlus" } : {}),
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

test.describe("Phase 6 upload journey — processing state + 402 gate", () => {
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

  test("a just-uploaded report shows processing (never a false error), then results", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

    const u = await makeFreeUser(admin);
    uids.push(u.uid);
    await signIn(page, u.email);
    // Seed the queued report AFTER sign-in — the exact state right after an upload.
    const rid = await addReport(admin, u.uid, "queued");

    // The post-upload redirect (?processing=true) → the processing screen, NEVER
    // the "We couldn't load this report" error.
    await page.goto(`/results/${rid}?processing=true`);
    await expect(page.getByTestId("processing-screen")).toBeVisible();
    await expect(page.getByText(/couldn.t load this report/i)).toHaveCount(0);

    // The pipeline completes → the report renders results on a direct load.
    await admin.from("reports").update({ status: "complete" }).eq("id", rid);
    await page.goto(`/results/${rid}`);
    await expect(page.getByTestId("back-to-reports")).toBeVisible();

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("a free user at the 2-report limit hits the plan-limit 402, not a rate-limit or generic error", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

    const u = await makeFreeUser(admin);
    uids.push(u.uid);
    await addReport(admin, u.uid, "complete");
    await addReport(admin, u.uid, "complete"); // AT the free limit (2)
    await signIn(page, u.email);

    await page.goto("/upload");
    // The plan-limit gate shows; the upload form is absent.
    await expect(page.getByTestId("upload-gated")).toBeVisible();
    await expect(page.getByTestId("upload-form")).toHaveCount(0);
    // It is the plan-limit conversion moment — not a rate-limit or generic error.
    await expect(page.getByText(/too many|rate.?limit|try again later/i)).toHaveCount(0);

    // Survives a reload (the gate is state, not a transient).
    await page.reload();
    await expect(page.getByTestId("upload-gated")).toBeVisible();

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
