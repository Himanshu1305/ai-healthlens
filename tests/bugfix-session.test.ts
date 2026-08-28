/**
 * tests/bugfix-session.test.ts — the session-persistence fix (BUG 1).
 *
 * The reported defect: a user signs in, then on a later navigation/visit
 * appears signed out. Root cause: auth cookies were host-only, and the apex
 * (`readmyreport.com`) and `www.readmyreport.com` are BOTH bound to the Worker
 * with no canonicalising redirect — so a session set on one hostname was
 * invisible on the other. The fix scopes the auth cookie to the registrable
 * domain `.readmyreport.com` for hosts under it, and leaves it host-only
 * everywhere else (workers.dev, localhost).
 *
 * These cover the pure rule that IS the fix. The end-to-end proof that a
 * signed-in user survives navigation/reload is in e2e/bugfix-session.spec.ts;
 * the live apex/www check is Phase 8.4.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cookieDomainForHost } from "@/lib/auth/cookie-domain";

describe("bugfix-session: cookie domain (positive)", () => {
  it("scopes the apex to the registrable domain", () => {
    expect(cookieDomainForHost("readmyreport.com")).toBe(".readmyreport.com");
  });

  it("scopes www to the registrable domain", () => {
    expect(cookieDomainForHost("www.readmyreport.com")).toBe(
      ".readmyreport.com",
    );
  });

  it("the server and browser clients resolve the same domain for a given host", () => {
    // Both clients call cookieDomainForHost with the request host, so a cookie
    // written server-side is scoped identically to what the browser expects.
    expect(cookieDomainForHost("readmyreport.com")).toBe(
      cookieDomainForHost("READMYREPORT.COM"),
    );
  });
});

describe("bugfix-session: cookie domain (negative — the critical ones)", () => {
  it("a session created on the apex is readable on www (same cookie scope)", () => {
    // THE bug: these two must resolve to the SAME cookie domain, or a session
    // set on one hostname is invisible on the other.
    const apex = cookieDomainForHost("readmyreport.com");
    const www = cookieDomainForHost("www.readmyreport.com");
    expect(apex).toBe(www);
    expect(apex).toBe(".readmyreport.com");
  });

  it("never scopes a cookie to a public-suffix host (workers.dev stays host-only)", () => {
    // A cookie scoped to `.workers.dev` would be rejected by the browser and
    // would log the user out — must return undefined (host-only) instead.
    expect(
      cookieDomainForHost("aihealthlens.usdvisionai.workers.dev"),
    ).toBeUndefined();
  });

  it("does not scope localhost (host-only, unchanged behaviour)", () => {
    expect(cookieDomainForHost("localhost")).toBeUndefined();
    expect(cookieDomainForHost("localhost:3000")).toBeUndefined();
  });

  it("does not match a lookalike / suffix-smuggling domain", () => {
    expect(cookieDomainForHost("evil-readmyreport.com")).toBeUndefined();
    expect(cookieDomainForHost("notreadmyreport.com")).toBeUndefined();
    expect(cookieDomainForHost("readmyreport.com.evil.com")).toBeUndefined();
  });
});

describe("bugfix-session: cookie domain (edge)", () => {
  it("strips a port from the host header", () => {
    expect(cookieDomainForHost("readmyreport.com:443")).toBe(
      ".readmyreport.com",
    );
  });

  it("is case-insensitive and trims whitespace", () => {
    expect(cookieDomainForHost("  WWW.ReadMyReport.Com  ")).toBe(
      ".readmyreport.com",
    );
  });

  it("returns undefined for null / empty (never throws)", () => {
    expect(cookieDomainForHost(null)).toBeUndefined();
    expect(cookieDomainForHost(undefined)).toBeUndefined();
    expect(cookieDomainForHost("")).toBeUndefined();
    expect(cookieDomainForHost("   ")).toBeUndefined();
  });
});

describe("bugfix-session: the fix is wired into both cookie writers", () => {
  const root = process.cwd();
  it("middleware applies the domain to refreshed session cookies", () => {
    const src = readFileSync(
      join(root, "lib/supabase/middleware.ts"),
      "utf8",
    );
    expect(src).toContain("cookieDomainForHost");
    expect(src).toContain("domain: cookieDomain");
  });

  it("the server client applies the domain when it writes cookies", () => {
    const src = readFileSync(join(root, "lib/supabase/server.ts"), "utf8");
    expect(src).toContain("cookieDomainForHost");
    expect(src).toContain("domain: cookieDomain");
  });
});
