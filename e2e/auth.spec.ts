import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Mobile viewport (390×844) is the default from playwright.config.ts.

test.describe("login page", () => {
  test("renders email (magic link) and a hidden password form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByTestId("google-signin")).toHaveCount(0);
    await expect(page.locator("#magic-email")).toBeVisible();
    // password form collapsed by default
    await expect(page.getByTestId("password-form")).toHaveCount(0);
    await page.getByTestId("password-toggle").click();
    await expect(page.getByTestId("password-form")).toBeVisible();
  });

  test("shows the check-your-email state after submitting the magic link", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.locator("#magic-email").fill("someone@example.com");
    await page.getByRole("button", { name: /magic link/i }).click();
    await expect(page.getByTestId("check-email")).toBeVisible();
  });

  test("shows a calm error banner on ?error=auth_failed", async ({ page }) => {
    await page.goto("/login?error=auth_failed");
    await expect(page.getByTestId("login-error")).toBeVisible();
  });
});

test.describe("consent access control", () => {
  test("redirects to /login when unauthenticated", async ({ page }) => {
    await page.goto("/consent");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("header + footer navigation", () => {
  test("header shows How it works and Sign in (logged out)", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "How it works" }).first(),
    ).toBeVisible();
    await expect(page.getByTestId("nav-signin")).toBeVisible();
  });

  test("homepage has the how-it-works section target", async ({ page }) => {
    await page.goto("/#how-it-works");
    await expect(page.locator("#how-it-works")).toBeVisible();
  });

  test("footer lists How it works under Product", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(
      footer.getByRole("link", { name: "How it works" }),
    ).toBeVisible();
  });
});

// Authenticated consent flow — creates a throwaway user, signs in via the
// password form (with next=/consent so it lands on the consent page), and
// exercises the checkbox/disabled/error behavior.
const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

test.describe("consent form (authenticated)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  const PASSWORD = "Consent-E2E-Pw-9!x";
  let admin: SupabaseClient;
  let uid = "";
  let email = "";

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    email = `p2-e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
  });

  test.afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  test("checkboxes unticked, Continue disabled, inline error, then enabled", async ({
    page,
  }) => {
    await page.goto("/login?next=%2Fconsent");
    await page.getByTestId("password-toggle").click();
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/consent/);

    const checkboxes = page.getByRole("checkbox");
    await expect(checkboxes).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await expect(checkboxes.nth(i)).not.toBeChecked();
    }

    const cont = page.getByTestId("consent-continue");
    await expect(cont).toHaveAttribute("aria-disabled", "true");

    // Not natively disabled (a real user can click a visually-disabled button);
    // force past Playwright's aria-disabled actionability check.
    await cont.click({ force: true });
    await expect(page.getByTestId("consent-error")).toBeVisible();

    await checkboxes.nth(0).check();
    await expect(cont).toHaveAttribute("aria-disabled", "false");
  });
});

test.describe("desktop spot-check", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("login renders on desktop", async ({ page }) => {
    const res = await page.goto("/login");
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId("password-toggle")).toBeVisible();
  });
});
