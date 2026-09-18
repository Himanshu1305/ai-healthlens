import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/app-layout-width.spec.ts — authenticated-app layout width fix. The main
 * content on /dashboard, /results/[id] and /profile now fills the space beside the
 * sidebar (max-w-[1400px]) instead of a narrow centred column. Requires a real
 * Supabase session (protected pages redirect to /login otherwise), so this is
 * gated on service credentials and skips locally — it runs in CI.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
// A browser login only completes on a live/seeded/authed env; locally it redirects
// to /login (the running server isn't configured for interactive auth). Gate on
// E2E_LIVE, matching the other signed-in journeys (e.g. fixes3-journey-pro).
const liveEnv = !!process.env.E2E_LIVE;
const PASSWORD = "App-Layout-Pw-1!x";
const SHOTS = "screenshots/app-layout";

async function seed(admin: SupabaseClient) {
  const email = `app-layout-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan: "pro", display_name: "Kamlesh" }).eq("id", uid);
  const reportId = crypto.randomUUID();
  await admin.from("reports").insert({
    id: reportId, owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-08-01", lab_name: "MedPlus", patient_name: "Kamlesh Kumar", member_id: null,
  });
  return { uid, email, reportId };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe("authenticated app — content fills the width beside the sidebar", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");
  let admin: SupabaseClient;
  let ctx: { uid: string; email: string; reportId: string };

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    ctx = await seed(admin);
  });

  test.afterAll(async () => {
    if (admin && ctx) await admin.auth.admin.deleteUser(ctx.uid).catch(() => {});
  });

  test("POSITIVE: /dashboard, /profile, /results fill the width at 1280×800 (margins gone)", async ({ page }) => {
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(e.message));
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, ctx.email);

    // The persistent sidebar is present and unchanged (~220px expanded).
    const rail = await page.getByTestId("app-sidebar").boundingBox();
    expect(rail, "sidebar rail present").not.toBeNull();
    expect(Math.round(rail!.width)).toBeGreaterThanOrEqual(200);
    expect(Math.round(rail!.width)).toBeLessThanOrEqual(240);

    // Dashboard main content reaches near the right edge (no large right margin).
    const dash = await page.getByTestId("dashboard-timeline").boundingBox();
    expect(dash, "dashboard timeline present").not.toBeNull();
    expect(dash!.x + dash!.width, "content reaches near the right edge").toBeGreaterThan(1200);
    expect(dash!.width, "content is much wider than the old ~672px column").toBeGreaterThan(900);
    await page.screenshot({ path: `${SHOTS}/dashboard-1280.png`, fullPage: true });

    // Profile fills the width too.
    await page.goto("/profile");
    const profileMain = page.locator("main .mx-auto").first();
    const pbox = await profileMain.boundingBox();
    expect(pbox!.x + pbox!.width).toBeGreaterThan(1200);

    // Results fills the width too.
    await page.goto(`/results/${ctx.reportId}`);
    const resultsMain = page.locator("main .mx-auto").first();
    const rbox = await resultsMain.boundingBox();
    expect(rbox!.x + rbox!.width).toBeGreaterThan(1200);

    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("NEGATIVE: mobile 390×844 has no horizontal scroll (layout unchanged)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, ctx.email);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});
