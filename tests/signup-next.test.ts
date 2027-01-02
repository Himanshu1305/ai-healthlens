import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { sanitizeNext } from "@/lib/auth/redirect";

describe("sign-up → upload from the 'check my report free' box", () => {
  it("CTA sends visitors to sign-up with next=/upload", () => {
    expect(readFileSync("components/ReportCheckCta.tsx", "utf8")).toContain('href="/signup?next=%2Fupload"');
  });
  it("sign-up action carries next into the confirmation link", () => {
    const src = readFileSync("app/signup/actions.ts", "utf8");
    expect(src).toContain("sanitizeNext(String(formData.get(\"next\")");
    expect(src).toContain("/auth/callback?next=${encodeURIComponent(next)}");
  });
  it("new user confirming email lands on consent, then upload", () => {
    const to = decideCallbackRedirect({ code: "c", next: "/upload", exchangeOk: true, profileExists: true, consentComplete: false, confirmationContext: true });
    expect(to).toBe("/consent?next=%2Fupload");
  });
  it("returning user with consent lands straight on upload", () => {
    expect(decideCallbackRedirect({ code: "c", next: "/upload", exchangeOk: true, profileExists: true, consentComplete: true, confirmationContext: true })).toBe("/upload");
  });
  it("outside URLs are never accepted as next", () => {
    expect(sanitizeNext("https://evil.com", "/dashboard")).toBe("/dashboard");
    expect(sanitizeNext("//evil.com", "/dashboard")).toBe("/dashboard");
  });
});
