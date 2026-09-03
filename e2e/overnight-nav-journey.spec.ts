/**
 * e2e/overnight-nav-journey.spec.ts — OVERNIGHT nav journey, both viewports, with
 * a pageerror + console-error listener bound from step 1.
 *
 * Part 1 (signed-out): Why us + the Pricing dropdown in the nav; Privacy and
 * Security reachable from the footer (NAV N2 moved them out of the nav); Compare
 * reached via the Pricing dropdown → the comparison table; reload holds.
 * Part 2 (Pro): Ask Meera in the nav → /meera (SEO title + meta); sign out removes it.
 * Part 3 (Free): Ask Meera → the /meera upsell to /pricing.
 * Part 4 (articles): /learn lists an article; it opens with title, body, links.
 *
 * The /why-readmyreport steps are added in Phase 8 when that page ships.
 * Gated on Supabase service credentials.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Overnight-Nav-Pw-1!z";

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PW);
  await f.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  const isMobile = vp.width === 390;

  test.describe(`overnight nav journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function seedUser(plan: string): Promise<{ email: string; uid: string }> {
      const email = `overnav-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      const uid = u.user!.id;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid).catch(() => {}); });
      await admin.from("profiles").update({ plan }).eq("id", uid);
      const { data: cv } = await admin.from("consent_versions").select("id").eq("purpose", "analysis").eq("lang", "en");
      for (const v of cv ?? []) {
        await admin.from("user_consents").upsert(
          { user_id: uid, consent_version_id: (v as { id: string }).id, member_id: null, granted: true },
          { onConflict: "user_id,consent_version_id,member_id" },
        );
      }
      return { email, uid };
    }

    /** Reveal a header nav link — open the hamburger first on mobile. */
    async function openNav(page: Page) {
      if (isMobile) {
        await page.getByTestId("nav-hamburger").click();
        await expect(page.getByTestId("mobile-menu")).toBeVisible();
      }
    }
    const navLink = (page: Page, desktopId: string, mobileId: string) =>
      page.getByTestId(isMobile ? mobileId : desktopId);

    test("Part 1 — signed-out: Why us + Pricing dropdown in nav; Security/Privacy in footer; Compare via dropdown", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto("/");

      // 2 — Why us + the Pricing entry point are visible in the nav (NAV N2 moved
      // How it works and Security to the footer; N4 made Pricing a dropdown).
      await openNav(page);
      await expect(navLink(page, "nav-why", "mobile-nav-why")).toBeVisible();
      await expect(navLink(page, "nav-pricing", "mobile-nav-plans")).toBeVisible();
      // Close the full-screen mobile panel so it no longer overlays the footer.
      if (isMobile) await page.getByRole("button", { name: /close menu/i }).click();

      // 3 — Privacy is reachable from the footer, not the nav.
      await expect(page.locator('footer a[href="/privacy-first"]').first()).toBeVisible();
      await page.locator('footer a[href="/privacy-first"]').first().click();
      await expect(page).toHaveURL(/\/privacy-first/);
      await expect(page.locator("h1")).toBeVisible();

      // 4 — Security is reachable from the footer (A7), not the nav.
      await page.goto("/");
      await expect(page.locator('footer a[href="/security"]').first()).toBeVisible();
      await page.locator('footer a[href="/security"]').first().click();
      await expect(page).toHaveURL(/\/security/);
      await expect(page.locator("h1")).toBeVisible();

      // 5 — back to the homepage renders.
      await page.goto("/");
      await expect(page.locator("h1").first()).toBeVisible();

      // 6 — Compare via the Pricing dropdown (desktop) / the mobile Pricing group.
      await openNav(page);
      if (!isMobile) await page.getByTestId("nav-pricing").click();
      await navLink(page, "nav-pricing-compare", "mobile-nav-compare").click();
      await expect(page).toHaveURL(/\/compare/);
      await expect(page.getByTestId("compare-table")).toBeVisible();

      // 7 — the /why-readmyreport page links to Google's API terms with a real,
      // external href (the link renders in both the desktop table and the mobile
      // cards, so scope to the first and assert the href — not a placeholder).
      await page.goto("/why-readmyreport");
      const terms = page.getByTestId("gemini-terms-link").first();
      await expect(terms).toHaveAttribute("href", /^https:\/\/ai\.google\.dev\/gemini-api\/terms/);

      // 8 — reload /privacy-first still renders.
      await page.goto("/privacy-first");
      await page.reload();
      await expect(page.locator("h1")).toBeVisible();

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });

    test("Part 3b — /why-readmyreport names ChatGPT + Gemini; no 390px scroll", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 19 — navigate to /why-readmyreport by clicking from the homepage.
      await page.goto("/");
      await page.getByTestId("why-link").click();
      await expect(page).toHaveURL(/\/why-readmyreport/);

      // 20 — ChatGPT and Gemini are both visible on the page.
      await expect(page.getByText("ChatGPT", { exact: false }).first()).toBeVisible();
      await expect(page.getByText("Gemini", { exact: false }).first()).toBeVisible();

      // 21 — the comparison renders at 390px without horizontal page scroll.
      if (isMobile) {
        const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
        expect(noScroll).toBe(true);
        await expect(page.getByTestId("why-cards")).toBeVisible();
      }

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });

    test("Part 2 — Pro: Ask Meera in the nav → /meera (SEO); sign out removes it", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email } = await seedUser("pro");
      await login(page, email);
      await page.goto("/");

      // 10 — Ask Meera visible in the nav.
      await openNav(page);
      await expect(navLink(page, "nav-ask-meera", "mobile-nav-ask-meera")).toBeVisible();

      // 11 — click Ask Meera → /meera.
      await navLink(page, "nav-ask-meera", "mobile-nav-ask-meera").click();
      await expect(page).toHaveURL(/\/meera/);
      await expect(page.getByRole("heading", { name: /Meet Meera/i })).toBeVisible();

      // 13 — SEO: title tag + meta description.
      await expect(page).toHaveTitle(/Ask Meera — Your AI Health Guide/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /knows your actual lab results/);

      // 14 — sign out → Ask Meera disappears from the nav.
      await page.evaluate(() => fetch("/api/auth/signout", { method: "POST" }));
      await page.goto("/");
      await openNav(page);
      await expect(navLink(page, "nav-ask-meera", "mobile-nav-ask-meera")).toHaveCount(0);

      // 15 — reload holds the signed-out state.
      await page.reload();
      await openNav(page);
      await expect(navLink(page, "nav-ask-meera", "mobile-nav-ask-meera")).toHaveCount(0);

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    });

    test("Part 3 — Free: Ask Meera → the /meera upsell to /pricing", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email } = await seedUser("free");
      await login(page, email);
      await page.goto("/");
      await openNav(page);
      await navLink(page, "nav-ask-meera", "mobile-nav-ask-meera").click();

      // 17 — the upsell is visible (never a broken page/403).
      await expect(page.getByTestId("meera-upsell")).toBeVisible();
      // 18 — it links to /pricing.
      await expect(page.getByTestId("meera-upsell-cta")).toHaveAttribute("href", "/pricing");

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    });

    test("Part 4 — articles: /learn lists an article that opens with title + body + links", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 22 — /learn lists at least one article link.
      await page.goto("/learn");
      const article = page.locator('a[href*="/learn/"]').filter({ hasNot: page.locator('[aria-hidden="true"]') }).first();
      await expect(article).toBeVisible();

      // 23 — click an article → title, body, internal links.
      await article.click();
      await expect(page.locator("h1")).toBeVisible();
      expect((await page.locator("p").count())).toBeGreaterThan(0);
      expect(await page.locator('a[href^="/"]').count()).toBeGreaterThan(0);

      // 24 — zero console errors and pageerrors.
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });
  });
}
