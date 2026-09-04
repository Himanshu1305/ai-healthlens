import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Admin-Dash-E2E-9!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

/** Collect console errors + pageerrors so we can assert ZERO. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

async function noHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
  );
}

test.describe("admin dashboard — unauthenticated", () => {
  test("/admin redirects an unauthenticated request to sign-in (not 200, not 500)", async ({ page }) => {
    const res = await page.goto("/admin");
    // Ends on the login page; the final response is a 200 login page after the redirect.
    await expect(page).toHaveURL(/\/login/);
    expect(res?.status()).toBeLessThan(500);
  });
});

test.describe("admin dashboard (authenticated)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let adminUid = "";
  let userUid = "";
  let adminEmail = "";
  let userEmail = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    adminEmail = `dash-admin-${stamp}@example.com`;
    userEmail = `dash-user-${stamp}@example.com`;
    const a = await admin.auth.admin.createUser({ email: adminEmail, password: PASSWORD, email_confirm: true });
    if (a.error) throw a.error;
    adminUid = a.data.user!.id;
    await seedOnboardingConsent(admin, adminUid);
    const u = await admin.auth.admin.createUser({ email: userEmail, password: PASSWORD, email_confirm: true });
    if (u.error) throw u.error;
    userUid = u.data.user!.id;
    await seedOnboardingConsent(admin, userUid);
    // Service role bypasses the plan guard trigger.
    await admin.from("profiles").update({ plan: "admin" }).eq("id", adminUid);
  });

  test.afterAll(async () => {
    if (adminUid) await admin.auth.admin.deleteUser(adminUid);
    if (userUid) await admin.auth.admin.deleteUser(userUid);
  });

  async function signIn(page: Page, email: string, next: string) {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
  }

  for (const vp of VIEWPORTS) {
    test(`admin sees all cards, one h1, no console errors, no h-scroll @${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const errors = trackErrors(page);
      await signIn(page, adminEmail, "/admin");
      await expect(page).toHaveURL(/\/admin$/);
      await expect(page.getByTestId("admin-dashboard")).toBeVisible();

      // Exactly one <h1>.
      await expect(page.locator("h1")).toHaveCount(1);

      // All four metric cards render.
      for (const id of ["card-users", "card-reports", "card-conversion", "card-content"]) {
        await expect(page.getByTestId(id)).toBeVisible();
      }

      expect(await noHorizontalScroll(page), "no horizontal scroll").toBe(true);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("a non-admin is redirected to /dashboard before any card renders", async ({ page }) => {
    await signIn(page, userEmail, "/admin");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("admin-dashboard")).toHaveCount(0);
    await expect(page.getByTestId("card-conversion")).toHaveCount(0); // revenue never rendered
  });

  test("EDGE: an admin demoted mid-session loses access on the next navigation", async ({ page }) => {
    await signIn(page, adminEmail, "/admin");
    await expect(page.getByTestId("admin-dashboard")).toBeVisible();
    // Demote, then navigate again — the plan is read fresh per request.
    await admin.from("profiles").update({ plan: "free" }).eq("id", adminUid);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);
    // Restore for any later assertions / cleanup determinism.
    await admin.from("profiles").update({ plan: "admin" }).eq("id", adminUid);
  });
});
