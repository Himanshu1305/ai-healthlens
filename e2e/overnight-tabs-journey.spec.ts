/**
 * e2e/overnight-tabs-journey.spec.ts — OVERNIGHT Phase 1: the results-page tab
 * walk, both viewports. A pageerror + console-error listener is bound from step 1.
 *
 * Part 1 (Pro): exactly three tabs — Report summary, Ask Meera, For your doctor,
 * in that order; the first is active with the botanical-green indicator; both
 * carry their signpost; the counter reads "X questions remaining today" and
 * decrements on a message; the doctor tab has the questions/PDF; reload resets to
 * Report summary; navigating away and back keeps the tabs.
 * Part 2 (Free): Ask Meera shows the upsell (never a broken tab); the summary and
 * doctor tabs work.
 * Part 3 (Mobile): no horizontal scroll on the tab bar; all three labels readable;
 * the Ask Meera input sits in the lower half of the viewport.
 *
 * Gated on Supabase service credentials.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Overnight-Tabs-Pw-1!z";
const EXPECTED_TABS = ["Report summary", "Ask Meera", "For your doctor"];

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
  test.describe(`overnight tabs journey — ${vp.name}`, () => {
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
      const email = `overtab-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      const uid = u.user!.id;
      cleanup.push(async () => {
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      });
      await admin.from("profiles").update({ plan }).eq("id", uid);
      // The consent gate redirects a user with no `analysis` consent to /consent.
      const { data: cv } = await admin.from("consent_versions").select("id,purpose").eq("purpose", "analysis");
      for (const v of cv ?? []) {
        await admin.from("user_consents").upsert(
          { user_id: uid, consent_version_id: (v as { id: string }).id, member_id: null, granted: true },
          { onConflict: "user_id,consent_version_id,member_id" },
        );
      }
      return { email, uid };
    }

    /** Copy a real completed report onto a fresh owner; returns the new report id. */
    async function copyReport(uid: string): Promise<string> {
      const { data: src } = await admin.from("reports").select("*").eq("status", "complete").limit(1).single();
      const row = { ...(src as Record<string, unknown>) };
      const srcId = row.id as string;
      delete row.id; delete row.created_at; row.owner_id = uid; row.member_id = null; row.status = "complete";
      const { data: nr } = await admin.from("reports").insert(row).select("id").single();
      const id = (nr as { id: string }).id;
      const { data: params } = await admin.from("report_parameters").select("*").eq("report_id", srcId);
      const np = (params ?? []).map((p) => { const c = { ...(p as Record<string, unknown>) }; delete c.id; c.report_id = id; return c; });
      if (np.length) await admin.from("report_parameters").insert(np);
      const { data: an } = await admin.from("analyses").select("*").eq("report_id", srcId);
      const na = (an ?? []).map((a) => { const c = { ...(a as Record<string, unknown>) }; delete c.id; delete c.created_at; c.report_id = id; return c; });
      if (na.length) await admin.from("analyses").insert(na);
      return id;
    }

    const tabList = (page: Page) => page.getByTestId("results-tabs").getByRole("tab");

    test("Part 1 — Pro: three tabs, order, indicator, signposts, counter, persistence", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, uid } = await seedUser("pro");
      await copyReport(uid);
      await login(page, email);

      // 2 — navigate to the report by clicking from the dashboard.
      await page.goto("/dashboard");
      await page.locator(`a[href*="/results/"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`/results/`));

      // 3 — exactly three tabs.
      await expect(tabList(page)).toHaveCount(3);

      // 4 — iterate all tabs and assert the exact labels in order.
      const labels = await tabList(page).allInnerTexts();
      expect(labels.map((s) => s.trim())).toEqual(EXPECTED_TABS);

      // 5 — the first tab (Report summary) is active with the green indicator.
      await expect(page.getByTestId("tab-overall")).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("tab-active-indicator")).toBeVisible();

      // 6 — Report summary signpost.
      await page.getByTestId("tab-overall").click();
      await expect(page.getByTestId("signpost-summary")).toBeVisible();

      // 7 — Ask Meera signpost.
      await page.getByTestId("tab-agent").click();
      await expect(page.getByTestId("signpost-meera")).toBeVisible();

      // 8 — the counter is visible and reads "questions remaining today".
      const counter = page.getByTestId("agent-counter");
      await expect(counter).toBeVisible();
      await expect(counter).toContainText(/questions? remaining today/);
      const before = Number((await counter.innerText()).match(/(\d+)/)?.[1] ?? "-1");

      // 9 — send one message; the counter decrements by one (server-authoritative,
      // returned even if the model reply is a fallback).
      await page.getByTestId("agent-input").fill("What does my result mean for my diet?");
      await page.getByTestId("agent-send").click();
      await expect(counter).toContainText(new RegExp(`${before - 1} questions? remaining today`), { timeout: 30_000 });

      // 10 — For your doctor: questions or the PDF control.
      await page.getByTestId("tab-doctor").click();
      await expect(
        page.getByTestId("doctor-questions").or(page.getByTestId("doctor-pdf-lock")).or(page.getByTestId("doctor-pdf-button")).first(),
      ).toBeVisible();

      // 11 — reload: order persists and the active tab resets to Report summary.
      await page.reload();
      const labels2 = await tabList(page).allInnerTexts();
      expect(labels2.map((s) => s.trim())).toEqual(EXPECTED_TABS);
      await expect(page.getByTestId("tab-overall")).toHaveAttribute("aria-selected", "true");

      // 12 — navigate to the dashboard and back; the tabs still render.
      await page.goto("/dashboard");
      await page.locator(`a[href*="/results/"]`).first().click();
      await expect(tabList(page)).toHaveCount(3);

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });

    test("Part 2 — Free: Ask Meera shows the upsell; summary and doctor tabs work", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, uid } = await seedUser("free");
      const reportId = await copyReport(uid);
      await login(page, email);
      await page.goto(`/results/${reportId}`);

      // 15 — Ask Meera tab exists; clicking shows the upsell (not a broken tab).
      await page.getByTestId("tab-agent").click();
      await expect(page.getByTestId("agent-upsell")).toBeVisible();

      // 16 — Report summary tab works for free users.
      await page.getByTestId("tab-overall").click();
      await expect(page.getByTestId("signpost-summary")).toBeVisible();

      // 17 — For your doctor tab works for free users.
      await page.getByTestId("tab-doctor").click();
      await expect(page.getByTestId("tabpanel-doctor")).toBeVisible();

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    });

    test("Part 3 — Mobile: no tab-bar scroll, labels readable, Meera input reachable", async ({ page }) => {
      test.skip(vp.width !== 390, "mobile-only assertions");
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, uid } = await seedUser("pro");
      const reportId = await copyReport(uid);
      await login(page, email);
      await page.goto(`/results/${reportId}`);

      // 18 — no horizontal scroll (page fits its width at 390px).
      const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      expect(noScroll).toBe(true);

      // 19 — all three labels readable (visible, non-empty).
      for (const label of EXPECTED_TABS) {
        await expect(page.getByRole("tab", { name: label })).toBeVisible();
      }

      // 20 — the Ask Meera input sits in the lower half of the viewport.
      await page.getByTestId("tab-agent").click();
      const input = page.getByTestId("agent-input");
      await expect(input).toBeVisible();
      const box = await input.boundingBox();
      expect(box!.y).toBeGreaterThan(vp.height / 2);

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });
  });
}
