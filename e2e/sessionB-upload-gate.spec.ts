import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "SessionB-Upload-Pw-4!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

interface Seeded {
  id: string;
  email: string;
}

async function seed(
  admin: SupabaseClient,
  plan: string,
  reports: number,
  tag: string,
): Promise<Seeded> {
  const email = `sb-up-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  const id = data.user!.id;
  await seedOnboardingConsent(admin, id);
  await admin.from("profiles").update({ plan }).eq("id", id);
  for (let i = 0; i < reports; i++) {
    await admin
      .from("reports")
      .insert({ owner_id: id, report_type: "blood", status: "complete" });
  }
  return { id, email };
}

test.describe("sessionB upload gate", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let freeAtLimit: Seeded;
  let freeBelow: Seeded;
  let pro: Seeded;

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    freeAtLimit = await seed(admin, "free", 2, "lim");
    freeBelow = await seed(admin, "free", 1, "low");
    pro = await seed(admin, "pro", 3, "pro");
  });

  test.afterAll(async () => {
    for (const u of [freeAtLimit, freeBelow, pro]) {
      if (u?.id) await admin.auth.admin.deleteUser(u.id).catch(() => {});
    }
  });

  async function login(page: import("@playwright/test").Page, email: string) {
    await page.goto("/login?next=%2Fupload");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/upload/);
  }

  for (const vp of VIEWPORTS) {
    test(`free at limit sees the gated state; below-limit and pro see the form (${vp.name})`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Free user AT the limit → gated state on load, upgrade prompt visible,
      // the file picker is not present as the primary action.
      await login(page, freeAtLimit.email);
      await expect(page.getByTestId("upload-gated")).toBeVisible();
      await expect(page.getByTestId("upgrade-prompt")).toBeVisible();
      await expect(page.getByTestId("upgrade-cta")).toBeVisible();
      await expect(page.getByTestId("upload-form")).toHaveCount(0);
      await expect(page).toHaveTitle(/Upload your report/);
      await expect(page.locator("h1")).toHaveCount(1);

      // No horizontal scroll at 390.
      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }

      // The CTA navigates to pricing.
      await page.getByTestId("upgrade-cta").click();
      await expect(page).toHaveURL(/\/pricing/);

      // Free user BELOW the limit → normal upload form, no gate.
      await login(page, freeBelow.email);
      await expect(page.getByTestId("upload-form")).toBeVisible();
      await expect(page.getByTestId("upload-gated")).toHaveCount(0);

      // Pro user → normal upload form, no gate.
      await login(page, pro.email);
      await expect(page.getByTestId("upload-form")).toBeVisible();
      await expect(page.getByTestId("upload-gated")).toHaveCount(0);

      expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
    });
  }
});
