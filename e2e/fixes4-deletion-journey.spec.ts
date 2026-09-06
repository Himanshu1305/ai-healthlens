/**
 * e2e/fixes4-deletion-journey.spec.ts — the founder is about to test deletion
 * manually; the spec covers it FIRST (FIXES4 10.6). On a fresh fixture (never the
 * founder's account): delete a single report (persists), then delete the account
 * and assert the cascade against the LIVE database — every personal-data table is
 * emptied — while invoices and payments SURVIVE (retained for tax; user_id nulled
 * by ON DELETE SET NULL). Zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Fixes4-Del-Pw-10!z";

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fprofile");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

test.describe("Phase 10 deletion journey", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs an authenticated session + seeded account state");
  let admin: SupabaseClient;
  // CLEANUP 1.3 — a safety net so a UI self-deletion that does not fully complete
  // can never leak the created auth account into production (which is how the
  // fixes4-del-* accounts leaked). Deleting an already-gone user is a no-op.
  let createdUid: string | null = null;

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });

  test.afterAll(async () => {
    if (createdUid) await admin.auth.admin.deleteUser(createdUid).catch(() => {});
  });

  test("account deletion cascades personal data; invoices + payments are retained", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    await page.setViewportSize({ width: 1280, height: 800 });

    // --- Seed a fixture with the full spread of personal data + a tax record.
    const email = `fixes4-del-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data: created, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    const uid = created.user!.id;
    createdUid = uid; // tracked for the afterAll safety net (1.3)

    const member = crypto.randomUUID();
    await admin.from("family_members").insert({ id: member, owner_id: uid, label: "Asha" });
    const reportIds: string[] = [];
    for (const d of ["2026-07-01", "2026-08-01"]) {
      const rid = crypto.randomUUID();
      reportIds.push(rid);
      await admin.from("reports").insert({ id: rid, owner_id: uid, report_type: "blood", status: "complete", report_date: d, lab_name: "MedPlus" });
      await admin.from("report_parameters").insert({ report_id: rid, parameter_id: null, raw_name: "Hemoglobin", value: 13, canonical_value: 13, unit: "g/dL", ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: "normal", quality_flags: [] });
    }
    // A retained tax record (disposable series — never the real RMR counter). The
    // series is UNIQUE per run: the invoice is RETAINED by design (user_id nulled),
    // so a fixed series+seq would collide with a prior run's surviving invoice.
    const uniq = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
    const payId = `pay_del_${uniq}`;
    const invNo = `TEST/DEL/${uniq}`;
    await admin.from("payments").insert({ razorpay_payment_id: payId, user_id: uid, product: "subscription", amount: 19900, currency: "INR", status: "captured" });
    await admin.from("invoices").insert({
      invoice_no: invNo, series: `TEST/DEL/${uniq}`, seq: 1, user_id: uid, payment_id: payId,
      tax_mode: "IGST", currency: "INR", gross_amount: 199, taxable_value: 168.64, cgst: 0, sgst: 0, igst: 30.36,
      line_items: [{ sac: "998439", amount: 199, description: "Test" }],
    });

    // --- Sign in; delete a SINGLE report on the DASHBOARD (FIXES5 — reports live
    // there now) → gone, reload → still gone.
    await signIn(page, email);
    await expect(page).toHaveURL(/\/profile/); // wait for the session before navigating
    await page.goto("/dashboard");
    await expect(page.getByTestId("report-card")).toHaveCount(2);
    await page.getByTestId("delete-report-start").first().click();
    await page.getByTestId("delete-report-confirm-button").click();
    await expect(page.getByTestId("report-card")).toHaveCount(1);
    await page.reload();
    await expect(page.getByTestId("report-card")).toHaveCount(1);

    // --- Delete the account through the confirmation step, on Profile.
    await page.goto("/profile");
    await page.getByTestId("delete-account-input").fill("DELETE");
    await page.getByTestId("delete-account-input").locator("xpath=following::button[1]").click();
    // The account-delete redirects to the signed-out landing.
    await expect(page).toHaveURL(/\/\?deleted=1|\/$/);

    // --- Audit the cascade against the live DB.
    const count = async (table: string, col: string, val: string) =>
      (await admin.from(table).select("*", { count: "exact", head: true }).eq(col, val)).count ?? 0;

    await expect.poll(() => count("profiles", "id", uid)).toBe(0);
    expect(await count("reports", "owner_id", uid)).toBe(0);
    expect(await count("family_members", "owner_id", uid)).toBe(0);
    expect(await count("user_consents", "user_id", uid)).toBe(0);
    for (const rid of reportIds) {
      expect(await count("report_parameters", "report_id", rid)).toBe(0);
      expect(await count("analyses", "report_id", rid)).toBe(0);
    }
    // The auth user is gone.
    const authRes = await admin.auth.admin.getUserById(uid);
    expect(authRes.data.user).toBeNull();

    // --- Invoices + payments SURVIVE (retained for tax; user_id nulled).
    const inv = await admin.from("invoices").select("user_id").eq("invoice_no", invNo).maybeSingle();
    expect(inv.data).not.toBeNull();
    expect(inv.data!.user_id).toBeNull();
    const pay = await admin.from("payments").select("user_id").eq("razorpay_payment_id", payId).maybeSingle();
    expect(pay.data).not.toBeNull();
    expect(pay.data!.user_id).toBeNull();

    // Clean up the retained tax records this test created.
    await admin.from("invoices").delete().eq("invoice_no", invNo);
    await admin.from("payments").delete().eq("razorpay_payment_id", payId);

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
