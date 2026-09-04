import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/nav-meera-journey.spec.ts — the /meera journey at both viewports, with a
 * pageerror + console-error listener from step 1 (NAV testing standard).
 *
 * Public part (no auth): the hero SVG + the Pro callout are visible above the fold,
 * the corrected N8 copy shows, the old confusing copy is gone, and the bottom SVG
 * renders — at 390 and 1280, with no horizontal scroll at 390. The signed-in fixture
 * steps (free upsell / Pro) are gated on Supabase service credentials.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Nav-Meera-Pw-1!z";

function trackErrors(page: Page): { pageErrors: string[]; consoleErrors: string[] } {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test(`/meera public journey — ${vp.name}`, async ({ page }) => {
    const { pageErrors, consoleErrors } = trackErrors(page);
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // 1/2 — open /meera; the hero illustration is visible.
    await page.goto("/meera");
    await expect(page.getByTestId("meera-hero-illustration")).toBeVisible();

    // 3 — the Pro callout is in the hero, above the fold (no scroll), both viewports.
    const callout = page.getByTestId("meera-upsell");
    await expect(callout).toBeVisible();
    await expect(callout).toBeInViewport();

    // 4 — the corrected copy shows.
    await expect(callout).toContainText(/Meera is available on the Pro plan/);
    await expect(callout).toContainText(/upgrade to Pro/);

    // 5 — the old confusing copy does NOT appear.
    await expect(page.getByText("Meera is a Pro feature")).toHaveCount(0);

    // 6 — the bottom illustration renders.
    await expect(page.getByTestId("meera-bottom-illustration")).toBeVisible();

    // 11 — no horizontal scroll at 390px.
    if (vp.width === 390) {
      const noX = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      );
      expect(noX).toBe(true);
    }

    // 10 — zero console errors and pageerrors.
    expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
  });
}

test.describe("/meera signed-in journey (Supabase fixtures)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  // Desktop viewport so the AuthNav "Ask Meera" link is visible (on mobile it sits
  // behind the hamburger as mobile-nav-ask-meera).
  test.use({ viewport: { width: 1280, height: 800 } });
  let admin: SupabaseClient;
  const cleanup: Array<() => Promise<void>> = [];
  test.beforeAll(() => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });
  test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

  async function seedUser(plan: string): Promise<string> {
    const email = `nav-meera-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
    const uid = u.user!.id;
    await seedOnboardingConsent(admin, uid);
    cleanup.push(async () => { await admin.auth.admin.deleteUser(uid).catch(() => {}); });
    await admin.from("profiles").update({ plan }).eq("id", uid);
    return email;
  }
  async function login(page: Page, email: string) {
    await page.goto("/login?next=%2Fmeera");
    const f = page.getByTestId("password-form");
    await f.locator('input[name="email"]').fill(email);
    await f.locator('input[name="password"]').fill(PW);
    await f.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(meera|dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
  }

  test("7 — a free user reaches /meera from the nav and sees the upsell", async ({ page }) => {
    const email = await seedUser("free");
    await login(page, email);
    await page.goto("/");
    await page.getByTestId("nav-ask-meera").click();
    await expect(page).toHaveURL(/\/meera/);
    await expect(page.getByTestId("meera-upsell")).toBeVisible();
    await expect(page.getByTestId("meera-upsell-cta")).toHaveAttribute("href", "/pricing");
  });

  test("8/9 — a Pro user reaches /meera and the page renders; reload holds", async ({ page }) => {
    const email = await seedUser("pro");
    await login(page, email);
    await page.goto("/meera");
    await expect(page.getByRole("heading", { name: /Meet Meera/i })).toBeVisible();
    await expect(page.getByTestId("meera-hero-illustration")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: /Meet Meera/i })).toBeVisible();
  });
});
