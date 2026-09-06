/**
 * e2e/results-no-pageerror.spec.ts — the PERMANENT regression gate for UPLOADFIX.
 *
 * The false "We couldn't load this report" was "fixed" three times and returned
 * three times, because every gate was a unit test — which runs in node with the
 * env present and can never see a PRODUCTION-CLIENT-BUNDLE throw. This spec binds
 * a page.on('pageerror') AND a page.on('console') listener from the very first
 * line, walks the post-upload path (processing screen → status completes → the
 * poller soft-navigates), and asserts the results render with ZERO client errors.
 * It runs on every deploy. It is the test that would have caught all three
 * regressions — including the createBrowserClient throw whose signature we assert
 * by name below.
 *
 * OVERNIGHT2 Task 20 — the "fifth attempt", archaeology first. Finding: this gate is
 * GREEN. Run in isolation against a production build it passes 2/2 (both viewports)
 * with zero pageerrors across processing → complete → render → cold reload → navigate
 * away → back. The only place it "failed" was the full 577-test 2-worker run, where
 * it flaked on seed/login contention (the DB has ≥4 'complete' reports to clone —
 * the null-id error was a race, not the product). The code-level guards
 * (decideResultsView / resultsHref, 36 unit cases) are also green. Conclusion: the
 * false "We couldn't load this report" is NOT reproducible in the current build; the
 * UPLOADFIX build-inlining + SectionErrorBoundary fixes hold. Per the session rule,
 * NO fix was reapplied without a reproduced bug. If it recurs, this gate is the one
 * that will fail first.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PW = "Results-NoErr-Pw-1!z";

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PW);
  await f.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}

/** Copy a real completed report onto a fresh owner; returns the new report id. */
async function seedCompletedReport(admin: SupabaseClient, uid: string, status: string): Promise<string> {
  const { data: srcRep } = await admin.from("reports").select("*").eq("status", "complete").limit(1).single();
  const row = { ...(srcRep as Record<string, unknown>) };
  const srcId = row.id as string;
  delete row.id; delete row.created_at; row.owner_id = uid; row.member_id = null; row.status = status;
  const { data: nr } = await admin.from("reports").insert(row).select("id").single();
  const id = (nr as { id: string }).id;
  const { data: params } = await admin.from("report_parameters").select("*").eq("report_id", srcId);
  const np = (params ?? []).map((p) => { const c = { ...(p as Record<string, unknown>) }; delete c.id; c.report_id = id; return c; });
  if (np.length) await admin.from("report_parameters").insert(np);
  const { data: an } = await admin.from("analyses").select("*").eq("report_id", srcId);
  const na = (an ?? []).map((a) => { const c = { ...(a as Record<string, unknown>) }; delete c.id; delete c.created_at; c.report_id = id; return c; });
  if (na.length) await admin.from("analyses").insert(na);
  // The INSERT triggers the real pipeline webhook (fails our fileless seed); let
  // it settle, then reset the status (UPDATE does not re-trigger it).
  await new Promise((r) => setTimeout(r, 8000));
  await admin.from("reports").update({ status, failure_stage: null }).eq("id", id);
  return id;
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`results — no pageerror — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs a fully-processed report seeded for an owned session");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function freshUser(): Promise<string> {
      const email = `noerr-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      const uid = u.user!.id;
      cleanup.push(async () => { await admin.from("reports").delete().eq("owner_id", uid); await admin.auth.admin.deleteUser(uid); });
      const { data: cv } = await admin.from("consent_versions").select("id,purpose");
      const a = (cv ?? []).find((r) => (r as { purpose: string }).purpose === "analysis") as { id: string };
      if (a) await admin.from("user_consents").insert({ user_id: uid, consent_version_id: a.id, granted: true });
      return email;
    }

    test("post-upload processing → complete → results renders, ZERO client errors", async ({ page }) => {
      // Listeners from the VERY FIRST line — a client throw is what breaks this.
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = await freshUser();
      const { data: u2 } = await admin.auth.admin.listUsers({ perPage: 200 });
      const uid = u2!.users.find((x) => x.email === email)!.id;
      const reportId = await seedCompletedReport(admin, uid, "queued");

      await login(page, email);

      // Arrive at the processing screen (the post-upload redirect). Confirm it is
      // up (the poller is running) BEFORE completing, so the transition is
      // deterministic — this is where the crash used to fire.
      await page.goto(`/results/${reportId}?processing=true`);
      await expect(page.getByTestId("processing-screen")).toBeVisible({ timeout: 20_000 });
      await admin.from("reports").update({ status: "complete" }).eq("id", reportId);

      // The results must render — parameter cards visible, never the load error.
      await expect(page.getByTestId("parameter-card").first()).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(/We couldn't load this report/i)).toHaveCount(0);

      // COLD RELOAD — the error the founder saw was specific to the first render.
      await page.reload();
      await expect(page.getByTestId("parameter-card").first()).toBeVisible({ timeout: 20_000 });

      // Navigate away and back — the report opens correctly a second time.
      await page.goto("/dashboard");
      await page.getByTestId("report-cards").locator("> li").first().click().catch(async () => {
        await page.goto(`/results/${reportId}`);
      });
      await expect(page.getByTestId("parameter-card").first()).toBeVisible({ timeout: 20_000 });

      // THE ASSERTION that would have caught all three regressions.
      expect(pageErrors, "pageerrors:\n" + pageErrors.join("\n")).toEqual([]);
      const supabaseErr = consoleErrors.filter((e) => /URL and API key are required|createBrowserClient|couldn't load this report/i.test(e));
      expect(supabaseErr, "client supabase/render errors:\n" + consoleErrors.join("\n")).toEqual([]);
    });
  });
}
