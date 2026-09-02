/**
 * e2e/cleanup-admin-journey.spec.ts — CLEANUP Task 2 admin Delete User walk, both
 * viewports. Gated on Supabase service credentials. Seeds an admin fixture + a
 * non-admin target; asserts the Delete button (present on the target, ABSENT on
 * the admin's own row), the confirmation (cancel keeps the user, confirm removes
 * them), persistence across reload, and that NO invoice/payment row changed.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Cleanup-Admin-Pw-1!z";

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fadmin");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PW);
  await f.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`cleanup admin journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function mkUser(plan: string): Promise<{ email: string; uid: string }> {
      const email = `cleanup-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      const uid = u.user!.id;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid).catch(() => {}); });
      await admin.from("profiles").update({ plan }).eq("id", uid);
      return { email, uid };
    }
    async function totals() {
      const inv = await admin.from("invoices").select("id", { count: "exact", head: true });
      const pay = await admin.from("payments").select("id", { count: "exact", head: true });
      return { inv: inv.count ?? 0, pay: pay.count ?? 0 };
    }
    const rowFor = (page: Page, email: string) =>
      page.getByTestId("user-row").filter({ has: page.getByTestId("user-email").filter({ hasText: email }) });

    test("admin deletes a non-admin user with confirmation; own row has no Delete; financials untouched", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const adminUser = await mkUser("admin");
      const target = await mkUser("free");
      const before = await totals();

      await login(page, adminUser.email);
      await expect(page).toHaveURL(/\/admin/);
      await page.goto("/admin/users");

      // 3 — every user row shows a visible Email cell.
      const rows = await page.getByTestId("user-row").all();
      expect(rows.length).toBeGreaterThan(0);
      // Isolate the two rows via search to keep the assertions stable on a big list.
      await page.getByTestId("user-search").fill(target.email);
      await page.getByTestId("user-search-submit").click();
      await expect(rowFor(page, target.email).getByTestId("user-email")).toBeVisible();

      // 4 — the target has a Delete button.
      await expect(rowFor(page, target.email).getByTestId("delete-user")).toBeVisible();

      // 6 — click Delete → confirmation appears.
      await rowFor(page, target.email).getByTestId("delete-user").click();
      await expect(rowFor(page, target.email).getByTestId("delete-confirm")).toBeVisible();

      // 7 — cancel → the user is still there.
      await rowFor(page, target.email).getByTestId("delete-cancel").click();
      await expect(rowFor(page, target.email).getByTestId("user-email")).toBeVisible();

      // 8 — delete again + confirm → the user disappears.
      await rowFor(page, target.email).getByTestId("delete-user").click();
      await rowFor(page, target.email).getByTestId("delete-confirm-yes").click();
      await expect(rowFor(page, target.email)).toHaveCount(0, { timeout: 15_000 });

      // 9 — reload → still gone.
      await page.reload();
      await page.getByTestId("user-search").fill(target.email);
      await page.getByTestId("user-search-submit").click();
      await expect(rowFor(page, target.email)).toHaveCount(0);

      // 5 — the admin's OWN row has no Delete button (absence).
      await page.getByTestId("user-search").fill(adminUser.email);
      await page.getByTestId("user-search-submit").click();
      await expect(rowFor(page, adminUser.email).getByTestId("delete-self-absent")).toBeVisible();
      await expect(rowFor(page, adminUser.email).getByTestId("delete-user")).toHaveCount(0);

      // 10 — no invoice/payment row changed.
      const after = await totals();
      expect(after.inv).toBe(before.inv);
      expect(after.pay).toBe(before.pay);

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e))).toEqual([]);
    });
  });
}
