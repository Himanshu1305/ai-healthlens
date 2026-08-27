import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the Supabase server client + next/navigation redirect so the server
// actions are unit-testable without request context.
const { authMock } = vi.hoisted(() => ({
  authMock: {
    signUp: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    getUser: vi.fn(),
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: authMock }),
  createServiceClient: () => ({ auth: authMock }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import { signUp } from "@/app/signup/actions";
import { sendResetLink } from "@/app/reset-password/actions";
import { updatePassword } from "@/app/reset-password/confirm/actions";
import { validateSignup, validatePasswordUpdate } from "@/lib/auth/validate";
import * as passwordReset from "@/lib/email/templates/password-reset";
import { DISCLAIMER_TEXT } from "@/lib/email/base";

function fd(obj: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  return f;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("validation (pure)", () => {
  it("validateSignup accepts valid input", () => {
    // Session B: a name is now required at registration.
    expect(validateSignup({ name: "Asha", email: "a@b.com", password: "password1", confirm: "password1" })).toEqual({ ok: true });
  });
  it("validateSignup rejects mismatch / short / bad email / missing name", () => {
    expect(validateSignup({ name: "Asha", email: "a@b.com", password: "password1", confirm: "nope" })).toEqual({ ok: false, error: "mismatch" });
    expect(validateSignup({ name: "Asha", email: "a@b.com", password: "short", confirm: "short" })).toEqual({ ok: false, error: "password" });
    expect(validateSignup({ name: "Asha", email: "nope", password: "password1", confirm: "password1" })).toEqual({ ok: false, error: "email" });
    expect(validateSignup({ name: "  ", email: "a@b.com", password: "password1", confirm: "password1" })).toEqual({ ok: false, error: "name" });
  });
  it("validatePasswordUpdate", () => {
    expect(validatePasswordUpdate({ password: "password1", confirm: "password1" })).toEqual({ ok: true });
    expect(validatePasswordUpdate({ password: "password1", confirm: "x" })).toEqual({ ok: false, error: "mismatch" });
    expect(validatePasswordUpdate({ password: "short", confirm: "short" })).toEqual({ ok: false, error: "password" });
  });
});

describe("signUp action", () => {
  it("valid input → Supabase signUp called, returns sent", async () => {
    authMock.signUp.mockResolvedValue({ data: { user: null }, error: null });
    const r = await signUp({}, fd({ name: "Asha", email: "a@b.com", password: "password1", confirm: "password1" }));
    expect(authMock.signUp).toHaveBeenCalledOnce();
    expect(r).toMatchObject({ sent: true });
  });
  it("missing name → error, no Supabase call (Session B: name required)", async () => {
    const r = await signUp({}, fd({ email: "a@b.com", password: "password1", confirm: "password1" }));
    expect(r).toEqual({ error: "name" });
    expect(authMock.signUp).not.toHaveBeenCalled();
  });
  it("mismatched passwords → inline error, no Supabase call", async () => {
    const r = await signUp({}, fd({ name: "Asha", email: "a@b.com", password: "password1", confirm: "different" }));
    expect(r).toEqual({ error: "mismatch" });
    expect(authMock.signUp).not.toHaveBeenCalled();
  });
  it("short password → error, no call", async () => {
    const r = await signUp({}, fd({ name: "Asha", email: "a@b.com", password: "short", confirm: "short" }));
    expect(r).toEqual({ error: "password" });
    expect(authMock.signUp).not.toHaveBeenCalled();
  });
  it("invalid email → error, no call", async () => {
    const r = await signUp({}, fd({ name: "Asha", email: "nope", password: "password1", confirm: "password1" }));
    expect(r).toEqual({ error: "email" });
    expect(authMock.signUp).not.toHaveBeenCalled();
  });
  it("already-registered email → exists error, no crash", async () => {
    authMock.signUp.mockResolvedValue({ data: { user: null }, error: { message: "User already registered" } });
    const r = await signUp({}, fd({ name: "Asha", email: "a@b.com", password: "password1", confirm: "password1" }));
    expect(r).toEqual({ error: "exists" });
  });
});

describe("reset password actions", () => {
  it("sendResetLink valid → resetPasswordForEmail called", async () => {
    authMock.resetPasswordForEmail.mockResolvedValue({ error: null });
    const r = await sendResetLink({}, fd({ email: "a@b.com" }));
    expect(authMock.resetPasswordForEmail).toHaveBeenCalledOnce();
    expect(r).toMatchObject({ sent: true });
  });
  it("sendResetLink invalid email → error, no call", async () => {
    const r = await sendResetLink({}, fd({ email: "nope" }));
    expect(r).toEqual({ error: "email" });
    expect(authMock.resetPasswordForEmail).not.toHaveBeenCalled();
  });
  it("updatePassword valid → updateUser called + redirects to success", async () => {
    authMock.updateUser.mockResolvedValue({ error: null });
    await expect(
      updatePassword({}, fd({ password: "newpassword1", confirm: "newpassword1" })),
    ).rejects.toThrow(/password_reset_success/);
    expect(authMock.updateUser).toHaveBeenCalledOnce();
  });
  it("updatePassword mismatch → error, no call", async () => {
    const r = await updatePassword({}, fd({ password: "newpassword1", confirm: "x" }));
    expect(r).toEqual({ error: "mismatch" });
    expect(authMock.updateUser).not.toHaveBeenCalled();
  });
  // Note: the /reset-password/confirm page's "no recovery session → redirect"
  // guard is covered by the Playwright e2e (importing a JSX page into node-env
  // vitest isn't supported).
});

describe("password-reset email template", () => {
  it("does NOT contain the medical disclaimer (security email)", () => {
    const { html, subject } = passwordReset.render({
      brand: "ReadMyReport",
      appUrl: "https://app.example.com",
      resetUrl: "https://app.example.com/reset-password/callback?code=x",
      name: "Sam",
    });
    expect(html).not.toContain(DISCLAIMER_TEXT);
    expect(subject).toContain("Reset your");
    expect(html).toContain("Reset password"); // CTA present
  });
});
