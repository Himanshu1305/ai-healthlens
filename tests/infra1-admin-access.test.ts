import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { adminGate, canAccessAdmin } from "@/lib/admin/access";
import { isProtectedPath } from "@/lib/auth/routes";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("admin access gate (pure)", () => {
  it("POSITIVE: a plan='admin' user is allowed", () => {
    expect(canAccessAdmin("admin")).toBe(true);
    expect(adminGate(true, "admin")).toBe("allow");
  });

  it("NEGATIVE: free / pro are redirected to the dashboard (not shown the admin area)", () => {
    expect(adminGate(true, "free")).toBe("redirect-dashboard");
    expect(adminGate(true, "pro")).toBe("redirect-dashboard");
    expect(canAccessAdmin("free")).toBe(false);
    expect(canAccessAdmin("pro")).toBe(false);
  });

  it("NEGATIVE: an unauthenticated request is redirected to sign-in, not shown an error", () => {
    expect(adminGate(false, null)).toBe("redirect-login");
    expect(adminGate(false, "admin")).toBe("redirect-login"); // no session → login regardless
  });

  it("FOUNDER DECISION: 'unlimited' (the founder plan) is NOT admin — no auto-grant", () => {
    // admin == unlimited entitlements PLUS the business dashboard, a strictly
    // higher privilege. The founder stays 'unlimited'; a dedicated 'admin' grant
    // (Studio, service role) is required to view business metrics.
    expect(canAccessAdmin("unlimited")).toBe(false);
    expect(adminGate(true, "unlimited")).toBe("redirect-dashboard");
  });

  it("EDGE: a plan that changes admin→free loses access on the NEXT navigation", () => {
    // The gate is a pure function of the CURRENT plan; the page reads the plan
    // fresh per request, so a demotion takes effect on the next navigation.
    expect(adminGate(true, "admin")).toBe("allow");
    expect(adminGate(true, "free")).toBe("redirect-dashboard");
  });

  it("fails closed on an unknown/null plan", () => {
    expect(canAccessAdmin(null)).toBe(false);
    expect(canAccessAdmin(undefined)).toBe(false);
    expect(canAccessAdmin("superadmin")).toBe(false);
  });
});

describe("admin route is middleware-protected + unlisted (Phase 3.2)", () => {
  it("/admin and its subpaths are protected paths", () => {
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/admin/dictionary")).toBe(true);
  });

  it("the admin route is NOT in the sitemap (so site-coverage never flags it as an orphan)", () => {
    // site-coverage enumerates ONLY sitemap routes; an unlisted route can't be
    // an orphan. robots.ts additionally disallows /admin/ in production.
    expect(read("app/sitemap.ts")).not.toContain("/admin");
    expect(read("app/robots.ts")).toContain("/admin/");
  });
});

describe("the admin dashboard is server-only (no client Supabase — Phase 3.3)", () => {
  const page = read("app/admin/page.tsx");
  it("is a server component (no 'use client')", () => {
    expect(page.includes('"use client"')).toBe(false);
    expect(page.includes("'use client'")).toBe(false);
  });
  it("does not import the browser Supabase client", () => {
    expect(page.includes("@/lib/supabase/client")).toBe(false);
    expect(page.includes("createBrowserClient")).toBe(false);
  });
  it("gates with the server-side plan check (redirect, not a client hide)", () => {
    expect(page).toContain("adminGate");
    expect(page).toContain("redirect(");
  });
});
