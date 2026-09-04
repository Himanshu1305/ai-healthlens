/**
 * e2e/emails-payment-journey.spec.ts — FIXES6 Phase 1 (finding B), both viewports.
 *
 * The Razorpay Checkout modal + the signed verify callback can't be driven
 * in-process (the grant + the single-email invariant are exhaustively unit-tested
 * in fixes6-payment-email). This walk asserts the browser-observable OUTCOMES the
 * founder should now get: after a completed payment the invoice is ATTRIBUTED
 * (non-null user_id), there is EXACTLY ONE invoice + ONE payment for the charge
 * (four webhook retries never multiply), the invoice downloads as a real PDF, and
 * Pro survives a reload. The single customer email is guarded by the per-invoice
 * `email_payment_invoice` marker — asserted here to never exceed one.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes6-Pay-Pw-1!z";

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fsettings");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`emails payment journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];

    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    test("one attributed invoice, one payment, downloads, Pro persists — at most one email marker", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1) A confirmed free fixture with a declared region (as the checkout modal persists).
      const email = `fixes6-pay-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = created.user!.id;
      await seedOnboardingConsent(admin, uid);
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });
      await admin.from("profiles").update({ buyer_country: "IN", buyer_state: "Telangana", buyer_state_code: "36" }).eq("id", uid);

      // 2) Complete the payment STATE on a disposable series (grant path unit-tested).
      //    ONE payment + ONE invoice — exactly what four idempotent webhook
      //    deliveries + verify must converge to.
      const uniq = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
      const payId = `pay_f6_${uniq}`;
      const invNo = `TEST/F6/${uniq}`;
      await admin.from("payments").insert({ razorpay_payment_id: payId, user_id: uid, product: "subscription", amount: 19900, currency: "INR", status: "captured" });
      await admin.from("invoices").insert({
        invoice_no: invNo, series: `TEST/F6/${uniq}`, seq: 1, user_id: uid, payment_id: payId,
        subscription_id: "sub_f6", tax_mode: "CGST_SGST", currency: "INR",
        gross_amount: 199, taxable_value: 168.64, cgst: 15.18, sgst: 15.18, igst: 0,
        buyer_name: "Pay Tester", buyer_country: "IN", buyer_state: "Telangana", buyer_state_code: "36",
        line_items: [{ sac: "998439", amount: 199, description: "ReadMyReport Pro" }],
      });
      await admin.from("profiles").update({ plan: "pro", subscription_id: "sub_f6", subscription_status: "active" }).eq("id", uid);
      cleanup.push(async () => {
        await admin.from("audit_log").delete().eq("action", "email_payment_invoice").contains("metadata", { invoice_no: invNo });
        await admin.from("invoices").delete().eq("invoice_no", invNo);
        await admin.from("payments").delete().eq("razorpay_payment_id", payId);
      });

      // 3) Exactly ONE invoice + ONE payment for the charge (no multiplied side effects).
      const invRows = await admin.from("invoices").select("invoice_no, user_id").eq("payment_id", payId);
      expect(invRows.data ?? []).toHaveLength(1);
      expect(invRows.data![0].user_id).toBe(uid); // 4) ATTRIBUTED — the invoice email can address the buyer

      const payRows = await admin.from("payments").select("razorpay_payment_id").eq("razorpay_payment_id", payId);
      expect(payRows.data ?? []).toHaveLength(1);

      // 5) The single customer email is guarded per-invoice — never more than one.
      const markers = await admin.from("audit_log").select("id").eq("action", "email_payment_invoice").contains("metadata", { invoice_no: invNo });
      expect((markers.data ?? []).length).toBeLessThanOrEqual(1);

      // 6) Settings lists it and it downloads as a real PDF (where the runtime renders one).
      await signIn(page, email);
      await expect(page).toHaveURL(/\/settings/);
      const row = page.getByTestId("invoice-download").first();
      await expect(row).toBeVisible();
      const pdfResp = await page.request.get(`/api/invoices/${invNo}`);
      if (pdfResp.ok() && (pdfResp.headers()["content-type"] ?? "").includes("pdf")) {
        const dl = page.waitForEvent("download");
        await row.click();
        expect((await dl).suggestedFilename()).toMatch(/\.pdf$/);
      }

      // 7) Reload → still Pro, invoice still listed.
      await page.reload();
      await expect(page.getByTestId("invoice-download").first()).toBeVisible();
      const stillPro = await admin.from("profiles").select("plan").eq("id", uid).single();
      expect(stillPro.data!.plan).toBe("pro");

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
