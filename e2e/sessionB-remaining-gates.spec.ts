import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "SessionB-Rem-Pw-5!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

interface Seeded {
  id: string;
  email: string;
  reportId: string;
}

async function seed(
  admin: SupabaseClient,
  plan: string,
  tag: string,
  familyMembers: number,
): Promise<Seeded> {
  const email = `sb-rem-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  const id = data.user!.id;
  await seedOnboardingConsent(admin, id);
  await admin.from("profiles").update({ plan }).eq("id", id);
  const { data: r } = await admin
    .from("reports")
    .insert({ owner_id: id, report_type: "blood", status: "complete" })
    .select("id")
    .single();
  await admin.from("report_parameters").insert([
    { report_id: r!.id, raw_name: "Hemoglobin", value: 14, canonical_value: 14, unit: "g/dL", flag: "normal", ref_low: 13, ref_high: 17, ref_source: "printed_range" },
  ]);
  for (let i = 0; i < familyMembers; i++) {
    await admin
      .from("family_members")
      .insert({ owner_id: id, label: `Member ${i + 1}`, year_of_birth: 1985 });
  }
  return { id, email, reportId: r!.id as string };
}

async function login(page: Page, email: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

test.describe("sessionB remaining gates — assistant, family, reminders", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let free: Seeded;
  let pro: Seeded;

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    free = await seed(admin, "free", "free", 2); // downgrade case: 2 saved members
    pro = await seed(admin, "pro", "pro", 0);
  });

  test.afterAll(async () => {
    for (const u of [free, pro]) {
      if (u?.id) await admin.auth.admin.deleteUser(u.id).catch(() => {});
    }
  });

  for (const vp of VIEWPORTS) {
    test(`free: assistant, family and reminders are all locked; saved family preserved (${vp.name})`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Results: assistant locked, and the page layout is intact.
      await login(page, free.email, `/results/${free.reportId}`);
      // Redesign Phase 5: the assistant lives in the "What this means overall" tab.
      await page.getByTestId("tab-overall").click();
      await expect(page.getByTestId("assistant-lock")).toBeVisible();
      await expect(page.getByTestId("assistant-panel")).toHaveCount(0);
      await expect(page.locator("h1")).toHaveCount(1);

      // Family: locked, but the 2 saved members are STILL shown (read-only).
      await login(page, free.email, "/family");
      await expect(page.getByTestId("family-gated")).toBeVisible();
      await expect(page.getByTestId("family-list")).toBeVisible();
      await expect(page.getByTestId("family-readonly-note")).toBeVisible();
      await expect(page.getByText("Member 1")).toBeVisible();
      // No add form on the locked family page.
      await expect(page.locator('input[name="label"]')).toHaveCount(0);

      // Settings: retest reminder toggle is locked.
      await login(page, free.email, "/settings");
      await expect(page.getByTestId("reminder-locked")).toBeVisible();

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test(`pro: assistant, family and reminders are usable (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await login(page, pro.email, `/results/${pro.reportId}`);
      await expect(page.getByTestId("assistant-lock")).toHaveCount(0);

      await login(page, pro.email, "/family");
      await expect(page.getByTestId("family-gated")).toHaveCount(0);
      await expect(page.locator('input[name="label"]')).toBeVisible();

      await login(page, pro.email, "/settings");
      await expect(page.getByTestId("reminder-locked")).toHaveCount(0);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("a free user's assistant API call is refused with 402 (no model call)", async ({ page }) => {
    await login(page, free.email, "/dashboard");
    // Ensure the session cookie is established before the API call (else 401).
    await expect(page).toHaveURL(/\/dashboard/);
    const res = await page.request.post("/api/assistant", {
      data: { reportId: free.reportId, question: "explain this", intent: "explain_simpler" },
    });
    expect(res.status()).toBe(402);
    const body = await res.json();
    expect(body.error).toBe("assistant_locked");
  });
});
