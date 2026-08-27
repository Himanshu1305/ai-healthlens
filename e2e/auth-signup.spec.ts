import { test, expect } from "@playwright/test";

test.describe("signup page", () => {
  test("has both password fields; submit disabled until valid", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.locator("#signup-password")).toBeVisible();
    await expect(page.locator("#signup-confirm")).toBeVisible();

    const submit = page.getByTestId("signup-submit");
    await expect(submit).toBeDisabled();

    // Session B: a name is now required for a valid form.
    await page.locator("#signup-name").fill("Asha");
    await page.locator("#signup-email").fill("newuser@example.com");
    await page.locator("#signup-password").fill("password123");
    await page.locator("#signup-confirm").fill("password123");
    await expect(submit).toBeEnabled();

    // mismatch re-disables
    await page.locator("#signup-confirm").fill("different123");
    await expect(submit).toBeDisabled();
  });
});

test.describe("login page auth links", () => {
  test("shows Forgot password and Sign up links", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("link", { name: /forgot your password/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /sign up/i })).toBeVisible();
  });

  test("shows password-updated message when ?message=password_reset_success", async ({ page }) => {
    await page.goto("/login?message=password_reset_success");
    await expect(page.getByTestId("reset-success")).toBeVisible();
  });
});

test.describe("reset password flow", () => {
  test("renders the email form and the check-email state after submit", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByTestId("reset-form")).toBeVisible();
    await page.locator("#reset-email").fill("someone@example.com");
    await page.getByTestId("reset-submit").click();
    await expect(page.getByTestId("reset-check-email")).toBeVisible();
  });

  test("confirm page without a recovery session redirects to /reset-password", async ({ page }) => {
    await page.goto("/reset-password/confirm");
    await expect(page).toHaveURL(/\/reset-password(\?|$)/);
    await expect(page).not.toHaveURL(/\/confirm/);
  });
});
