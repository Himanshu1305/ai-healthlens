/**
 * e2e/admin-console.spec.ts — Phase 6: the admin console user records (finding G).
 *
 * An admin sees the user list; a non-admin is redirected BEFORE any data renders;
 * NO health data appears anywhere (asserted against a fixture whose report carries
 * parameter values, flags and a patient name). Grant Pro → reload → persisted;
 * revoke → reload → persisted; both write audit_log. The table scrolls within its
 * container at 390px. Zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Admin-Console-Pw-8!v";

// Distinctive health-data tokens that must NEVER surface on the console.
const SECRET_PARAM = "ZZQ_SecretParam";
const SECRET_VALUE = "987654";
const SECRET_FLAG = "critical_high";

async function makeUser(admin: SupabaseClient, plan: string) {
  const email = `admincon-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  if (plan !== "free") await admin.from("profiles").update({ plan }).eq("id", uid);
  return { uid, email };
}

async function seedHealthReport(admin: SupabaseClient, uid: string) {
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-06-01", lab_name: "MedPlus", patient_name: "Health Datum Person",
  });
  await admin.from("report_parameters").insert({
    report_id: rid, parameter_id: null, raw_name: SECRET_PARAM,
    value: Number(SECRET_VALUE), canonical_value: Number(SECRET_VALUE), unit: "mg/dL",
    ref_low: 1, ref_high: 2, ref_source: "printed_range", flag: SECRET_FLAG, quality_flags: [],
  });
  return rid;
}

async function signIn(page: Page, email: string, next = "%2Fdashboard") {
  await page.goto(`/login?next=${next}`);
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`Phase 6 admin console — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs a seeded admin session");
    let admin: SupabaseClient;
    const uids: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => {
      for (const uid of uids) {
        await admin.from("report_parameters").delete().eq("report_id", "");
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      }
    });

    test("admin sees users, no health data; grant/revoke persist; non-admin redirected", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const adminUser = await makeUser(admin, "admin");
      const target = await makeUser(admin, "free");
      uids.push(adminUser.uid, target.uid);
      await seedHealthReport(admin, target.uid);

      // --- Non-admin is redirected BEFORE any data renders.
      await signIn(page, target.email, "%2Fadmin%2Fusers");
      await expect(page).not.toHaveURL(/\/admin\/users/);
      await expect(page.getByTestId("users-table")).toHaveCount(0);
      await page.evaluate(() => fetch("/api/auth/signout", { method: "POST" }));

      // --- Admin sees the console.
      await signIn(page, adminUser.email, "%2Fadmin%2Fusers");
      await expect(page).toHaveURL(/\/admin\/users/);
      await expect(page.getByTestId("admin-users")).toBeVisible();

      // Find the target row by searching its email.
      await page.getByTestId("user-search").fill(target.email);
      await page.getByTestId("user-search-submit").click();
      const row = page.getByTestId("user-row").filter({ hasText: target.email });
      await expect(row).toHaveCount(1);
      await expect(row.getByTestId("user-plan")).toHaveText("free");

      // NO health data anywhere on the page.
      const body = await page.locator("body").innerText();
      expect(body).not.toContain(SECRET_PARAM);
      expect(body).not.toContain(SECRET_VALUE);
      expect(body).not.toContain(SECRET_FLAG);
      expect(body).not.toContain("Health Datum Person");

      // Table scrolls within its own container at 390px (page itself no overflow).
      if (vp.width === 390) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }

      // --- Grant Pro: requires confirmation, then persists.
      await row.getByTestId("grant-pro").click();
      await expect(page.getByTestId("plan-confirm")).toBeVisible();
      await page.getByTestId("plan-confirm-yes").click();
      // The write is the source of truth — wait for it before checking the UI.
      await expect
        .poll(async () => (await admin.from("profiles").select("plan").eq("id", target.uid).single()).data?.plan)
        .toBe("pro");
      // subscription_id stays null → protected from the downgrade sweep.
      expect(
        (await admin.from("profiles").select("subscription_id").eq("id", target.uid).single()).data
          ?.subscription_id,
      ).toBeNull();

      // Reload (fresh navigation, avoids racing the action) → the row shows pro.
      await page.goto(`/admin/users?q=${encodeURIComponent(target.email)}`);
      await expect(
        page.getByTestId("user-row").filter({ hasText: target.email }).getByTestId("user-plan"),
      ).toHaveText("pro");

      // --- Revoke Pro → free, persists.
      await page.getByTestId("user-row").filter({ hasText: target.email }).getByTestId("revoke-pro").click();
      await page.getByTestId("plan-confirm-yes").click();
      await expect
        .poll(async () => (await admin.from("profiles").select("plan").eq("id", target.uid).single()).data?.plan)
        .toBe("free");
      await page.goto(`/admin/users?q=${encodeURIComponent(target.email)}`);
      await expect(
        page.getByTestId("user-row").filter({ hasText: target.email }).getByTestId("user-plan"),
      ).toHaveText("free");

      // Both actions wrote audit_log entries.
      const { data: audits } = await admin
        .from("audit_log")
        .select("action")
        .eq("target_id", target.uid)
        .in("action", ["admin_grant_pro", "admin_revoke_pro"]);
      expect((audits ?? []).map((a) => a.action).sort()).toEqual(["admin_grant_pro", "admin_revoke_pro"]);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
