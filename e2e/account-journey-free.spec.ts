/**
 * e2e/account-journey-free.spec.ts — a free user sees NO Pro badge and NO Admin
 * link; the person selector is ABSENT with no family members. A reload re-asserts
 * all three (a free user briefly gaining a badge during hydration would be a real
 * bug). Zero console errors, both viewports.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-Free-Pw-2!y";

async function seed(admin: SupabaseClient) {
  const email = `acct-free-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  // A free user (default), one report, no family.
  await admin.from("reports").insert({
    id: crypto.randomUUID(), owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-06-01", lab_name: "MedPlus",
  });
  return { uid, email };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function assertNoPrivileges(page: Page, mobile: boolean) {
  if (mobile) await page.getByTestId("nav-hamburger").click();
  await expect(page.getByTestId("pro-tag")).toHaveCount(0);
  await expect(page.getByTestId("nav-admin")).toHaveCount(0);
  await expect(page.getByTestId("mobile-nav-admin")).toHaveCount(0);
  await expect(page.getByTestId("person-selector")).toHaveCount(0);
  if (mobile) await page.getByTestId("nav-hamburger").click().catch(() => {});
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`account journey (free) — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin);
    });
    test.afterAll(async () => {
      if (ctx) {
        await admin.from("reports").delete().eq("owner_id", ctx.uid);
        await admin.auth.admin.deleteUser(ctx.uid).catch(() => {});
      }
    });

    test("no badge, no admin link, no selector — even after a reload", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await signIn(page, ctx.email);
      await assertNoPrivileges(page, vp.mobile);

      await page.reload();
      await assertNoPrivileges(page, vp.mobile);

      // A free user's compare is unavailable with one report — explained, not hidden.
      await expect(page.getByTestId("compare-needs-two")).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
