import { describe, it, expect, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSbClient } from "@supabase/supabase-js";
import { isSafeNext, sanitizeNext } from "@/lib/auth/redirect";
import { isProtectedPath, loginRedirectFor } from "@/lib/auth/routes";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { updateSession } from "@/lib/supabase/middleware";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

describe("open-redirect validation (positive/negative/edge)", () => {
  it("accepts same-origin paths", () => {
    expect(isSafeNext("/dashboard")).toBe(true);
    expect(isSafeNext("/legal/privacy")).toBe(true);
    expect(isSafeNext("/")).toBe(true);
  });
  it("rejects absolute URLs and protocol-relative paths", () => {
    expect(isSafeNext("https://evil.com")).toBe(false);
    expect(isSafeNext("//evil.com")).toBe(false);
    expect(isSafeNext("/\\evil.com")).toBe(false);
    expect(isSafeNext("javascript:alert(1)")).toBe(false);
    expect(isSafeNext(null)).toBe(false);
    expect(isSafeNext(undefined)).toBe(false);
  });
  it("sanitizeNext falls back to /dashboard for unsafe values", () => {
    expect(sanitizeNext("https://evil.com")).toBe("/dashboard");
    expect(sanitizeNext("//evil.com")).toBe("/dashboard");
    expect(sanitizeNext("/settings")).toBe("/settings");
    expect(sanitizeNext(null, "/")).toBe("/");
  });
});

describe("protected-route classification", () => {
  it("protects app routes", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/family")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/settings/billing")).toBe(true);
  });
  it("leaves public routes open", () => {
    for (const p of [
      "/",
      "/upload",
      "/results/abc",
      "/pricing",
      "/security",
      "/legal/privacy",
      "/login",
      "/consent",
      "/auth/callback",
      "/api/reports",
      "/_next/static/chunk.js",
      "/favicon.ico",
      "/settingsx",
    ]) {
      expect(isProtectedPath(p)).toBe(false);
    }
  });
  it("builds a login redirect with the encoded next param", () => {
    expect(loginRedirectFor("/dashboard")).toBe("/login?next=%2Fdashboard");
    expect(loginRedirectFor("/settings/billing")).toBe(
      "/login?next=%2Fsettings%2Fbilling",
    );
  });
});

describe("callback redirect decision (positive/negative/edge)", () => {
  it("no code → login with auth_failed", () => {
    expect(
      decideCallbackRedirect({ code: null, next: "/dashboard", exchangeOk: false, profileExists: false }),
    ).toBe("/login?error=auth_failed");
  });
  it("exchange failure (e.g. expired code) → login, not a crash", () => {
    expect(
      decideCallbackRedirect({ code: "abc", next: "/dashboard", exchangeOk: false, profileExists: false }),
    ).toBe("/login?error=auth_failed");
  });
  it("new user → consent with next preserved", () => {
    expect(
      decideCallbackRedirect({ code: "abc", next: "/family", exchangeOk: true, profileExists: false }),
    ).toBe("/consent?next=%2Ffamily");
  });
  it("returning user → next", () => {
    expect(
      decideCallbackRedirect({ code: "abc", next: "/settings", exchangeOk: true, profileExists: true }),
    ).toBe("/settings");
  });
  it("unsafe next → defaults to /dashboard", () => {
    expect(
      decideCallbackRedirect({ code: "abc", next: "https://evil.com", exchangeOk: true, profileExists: true }),
    ).toBe("/dashboard");
    expect(
      decideCallbackRedirect({ code: "abc", next: "//evil.com", exchangeOk: true, profileExists: true }),
    ).toBe("/dashboard");
  });
  it("next=/ accepted", () => {
    expect(
      decideCallbackRedirect({ code: "abc", next: "/", exchangeOk: true, profileExists: true }),
    ).toBe("/");
  });
});

describe("updateSession", () => {
  it("returns a NextResponse and no user for an anonymous request", async () => {
    const req = new NextRequest("http://localhost:3000/upload");
    const { response, user } = await updateSession(req);
    expect(response).toBeInstanceOf(NextResponse);
    expect(user).toBeNull();
  });

  it("logs and returns the original response when client setup throws", async () => {
    // Force a deterministic failure inside updateSession's try (missing env →
    // createServerClient throws synchronously) to exercise the catch path.
    const req = new NextRequest("http://localhost:3000/upload");
    const saved = process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { response, user } = await updateSession(req);
      expect(response).toBeInstanceOf(NextResponse);
      expect(user).toBeNull();
      expect(errSpy).toHaveBeenCalled();
    } finally {
      process.env.NEXT_PUBLIC_SUPABASE_URL = saved;
      errSpy.mockRestore();
    }
  });
});

describe.runIf(hasDb)("profiles trigger (live DB)", () => {
  it("creates a profiles row within 1s of a new auth user", async () => {
    const admin = createSbClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const email = `p1-trigger-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: "Trigger-Test-Pw-9!x",
      email_confirm: true,
    });
    expect(error).toBeNull();
    const uid = data.user!.id;
    try {
      let found = false;
      for (let i = 0; i < 10; i++) {
        const { data: p } = await admin
          .from("profiles")
          .select("id")
          .eq("id", uid)
          .maybeSingle();
        if (p) {
          found = true;
          break;
        }
        await sleep(100);
      }
      expect(found).toBe(true);
    } finally {
      await admin.auth.admin.deleteUser(uid);
    }
  });
});
