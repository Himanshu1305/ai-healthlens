/**
 * e2e/fixes5-invoice-journey.spec.ts — the invoice PDF, walked as the founder did.
 *
 * The bug: clicking download returned pdf_render_http_400 (Cloudflare Browser
 * Rendering, unconfigured). The fix renders in-runtime with pdf-lib — no external
 * service — so a REAL download event now fires even locally. That download event,
 * with a non-empty file, is the assertion that proves the bug is fixed.
 *
 * A DISPOSABLE invoice series is used so the founder's real RMR counter is never
 * touched. Both viewports.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { readFileSync, statSync } from "node:fs";
import { extractText, getDocumentProxy } from "unpdf";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes5-Invoice-Pw-1!z";

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function openSettings(page: Page, mobile: boolean) {
  if (mobile) {
    await page.getByTestId("nav-hamburger").click();
    await page.getByTestId("mobile-nav-settings").click();
  } else {
    await page.getByTestId("nav-account").click();
    await page.getByTestId("nav-settings").click();
  }
  await expect(page).toHaveURL(/\/settings/);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`fixes5 invoice journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => {
      for (const fn of cleanup) await fn().catch(() => {});
    });

    test("the invoice lists in Settings and downloads a real, non-empty PDF", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `fixes5-inv-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = created.user!.id;
      await seedOnboardingConsent(admin, uid);
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });

      // Seed a paid invoice on a DISPOSABLE series (never the real RMR counter).
      const uniq = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
      const invNo = `TEST/INV/${uniq}`;
      const payId = `pay_inv_${uniq}`;
      await admin.from("payments").insert({ razorpay_payment_id: payId, user_id: uid, product: "subscription", amount: 19900, currency: "INR", status: "captured" });
      await admin.from("invoices").insert({
        invoice_no: invNo, series: `TEST/INV/${uniq}`, seq: 1, user_id: uid, payment_id: payId,
        subscription_id: "sub_inv", tax_mode: "IGST", currency: "INR",
        gross_amount: 199, taxable_value: 168.64, cgst: 0, sgst: 0, igst: 30.36,
        buyer_name: "Sahil Sharma", buyer_country: "IN", buyer_state: "Telangana", buyer_state_code: "36",
        line_items: [{ sac: "998439", amount: 199, description: "ReadMyReport Pro" }],
      });
      await admin.from("profiles").update({ plan: "pro", subscription_status: "active" }).eq("id", uid);
      cleanup.push(async () => {
        await admin.from("invoices").delete().eq("invoice_no", invNo);
        await admin.from("payments").delete().eq("razorpay_payment_id", payId);
      });

      await signIn(page, email);
      await openSettings(page, vp.mobile);

      // The invoice is listed.
      await expect(page.getByTestId("invoices-section")).toBeVisible();
      const dl = page.getByTestId("invoice-download").first();
      await expect(dl).toBeVisible();

      // Clicking download fires a REAL download event with a non-empty PDF — the
      // assertion that proves pdf_render_http_400 is fixed.
      const downloadPromise = page.waitForEvent("download");
      await dl.click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/\.pdf$/);
      const path = await download.path();
      expect(path).toBeTruthy();
      const bytes = readFileSync(path!);
      expect(statSync(path!).size).toBeGreaterThan(1000); // a real, non-empty PDF
      expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");

      // INVOICE: the DOWNLOADED PDF carries the deliverables end-to-end — the ₹
      // Rupee symbol (DejaVu, never an "INR" fallback) and the USD Vision AI
      // reference layout (SUPPLIER / AMOUNT IN WORDS sections).
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { text } = await extractText(pdf, { mergePages: true });
      const flat = text.replace(/\s+/g, " ");
      expect(flat).toContain("₹199.00");
      expect(flat).not.toContain("INR 199");
      expect(flat).toContain("SUPPLIER");
      expect(flat).toContain("AMOUNT IN WORDS");

      // Reload → the invoice still lists.
      await page.reload();
      await expect(page.getByTestId("invoice-download").first()).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
