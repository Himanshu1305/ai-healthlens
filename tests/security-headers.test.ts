import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "@/lib/security-headers";

describe("security headers", () => {
  const headers = Object.fromEntries(securityHeaders().map((h) => [h.key, h.value]));

  it("sends every required header", () => {
    for (const k of [
      "Strict-Transport-Security",
      "Content-Security-Policy",
      "X-Frame-Options",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
    ]) {
      expect(headers[k], k).toBeTruthy();
    }
    expect(headers["Strict-Transport-Security"]).toContain("max-age=31536000");
    expect(headers["X-Frame-Options"]).toBe("DENY");
  });

  it("allows what the app actually loads, and nothing unsafe in production", () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("https://checkout.razorpay.com");
    expect(csp).toContain("frame-src https://api.razorpay.com");
    expect(csp).toContain("wss://ayoqespnnkoqkxdahihv.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy(true)).toContain("unsafe-eval");
  });

  it("is wired into next.config for every route", async () => {
    const { readFileSync } = await import("node:fs");
    const cfg = readFileSync("next.config.ts", "utf8");
    expect(cfg).toMatch(/async headers\(\)/);
    expect(cfg).toContain('source: "/:path*"');
    expect(cfg).toContain("securityHeaders(");
  });
});
