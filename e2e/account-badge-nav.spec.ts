/**
 * e2e/account-badge-nav.spec.ts — Phase 1: the Pro badge and Admin nav link.
 *
 * An admin fixture sees BOTH the Pro badge and the Admin link; a free fixture
 * sees NEITHER (asserted absent, not merely CSS-hidden). At 390×844 the header
 * chrome lives behind the hamburger, so the panel is opened before asserting
 * visibility. No horizontal scroll at 390px; zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Account-Badge-Pw-4!z";

async function seed(admin: SupabaseClient, plan: string) {
  const email = `acct-badge-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  if (plan !== "free") await admin.from("profiles").update({ plan }).eq("id", uid);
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

/** On mobile the header chrome is behind the hamburger; open it so badge/link show. */
async function openMobileMenuIfNeeded(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByTestId("nav-hamburger").click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`Phase 1 badge/admin — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const uids: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => {
      for (const uid of uids) await admin.auth.admin.deleteUser(uid).catch(() => {});
    });

    test("admin sees the Pro badge and Admin link; free sees neither", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // --- Admin fixture: badge + link BOTH visible.
      const adminUser = await seed(admin, "admin");
      uids.push(adminUser.uid);
      await signIn(page, adminUser.email);
      await openMobileMenuIfNeeded(page, vp.mobile);

      const badge = vp.mobile
        ? page.getByTestId("mobile-pro-tag-row").getByTestId("pro-tag")
        : page.getByTestId("pro-tag");
      const adminLink = vp.mobile
        ? page.getByTestId("mobile-nav-admin")
        : page.getByTestId("nav-admin");
      await expect(badge).toBeVisible();
      await expect(adminLink).toBeVisible();

      if (vp.mobile) {
        // no horizontal scroll at 390 (panel open)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }

      // Sign out to reset the session, then the free fixture.
      await page.evaluate(() => fetch("/api/auth/signout", { method: "POST" }));

      // --- Free fixture: NEITHER present anywhere (count 0 across the DOM).
      const freeUser = await seed(admin, "free");
      uids.push(freeUser.uid);
      await signIn(page, freeUser.email);
      await openMobileMenuIfNeeded(page, vp.mobile);
      await expect(page.getByTestId("pro-tag")).toHaveCount(0);
      await expect(page.getByTestId("nav-admin")).toHaveCount(0);
      await expect(page.getByTestId("mobile-nav-admin")).toHaveCount(0);
      // Reload — a free user must not briefly gain a badge on hydration either.
      await page.goto("/dashboard");
      await page.reload();
      await openMobileMenuIfNeeded(page, vp.mobile);
      await expect(page.getByTestId("pro-tag")).toHaveCount(0);
      await expect(page.getByTestId("nav-admin")).toHaveCount(0);

      if (vp.mobile) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
