import { describe, it, expect, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { DISCLAIMER_TEXT } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";
import * as welcome from "@/lib/email/templates/welcome";
import * as analysisReady from "@/lib/email/templates/analysis-ready";
import * as reportSaved from "@/lib/email/templates/report-saved";
// FIXES4 2.5: plan-upgraded/plan-cancelled were orphaned duplicates (no caller),
// superseded by subscription-activated/pro-welcome and subscription-cancelled.
import * as subscriptionCancelled from "@/lib/email/templates/subscription-cancelled";
import * as retestReminder from "@/lib/email/templates/retest-reminder";
import * as accountDeleted from "@/lib/email/templates/account-deleted";

// Mock Resend so send() never makes a network call.
vi.mock("resend", () => ({
  Resend: vi.fn().mockImplementation(() => ({
    emails: { send: vi.fn().mockRejectedValue(new Error("network down")) },
  })),
}));

const BRAND = "TestBrand";
const APP = "https://app.example.com";
const YEAR = String(new Date().getFullYear());

const rendered = [
  { key: "welcome", out: welcome.render({ brand: BRAND, appUrl: APP, name: "Sam", email: "sam@x.com" }) },
  { key: "analysis-ready", out: analysisReady.render({ brand: BRAND, appUrl: APP, reportUrl: `${APP}/results/1`, summary: "11 of 14 results within range", name: "Sam" }) },
  { key: "report-saved", out: reportSaved.render({ brand: BRAND, appUrl: APP, name: "Sam" }) },
  { key: "subscription-cancelled", out: subscriptionCancelled.render({ brand: BRAND, appUrl: APP, name: "Sam", email: "sam@x.com", endsOnLabel: "01/03/2026" }) },
  { key: "retest-reminder", out: retestReminder.render({ brand: BRAND, appUrl: APP, lastReportDate: "January 1, 2026", name: "Sam" }) },
  { key: "account-deleted", out: accountDeleted.render({ brand: BRAND, name: "Sam" }) },
];

describe("email templates — positive", () => {
  for (const { key, out } of rendered) {
    it(`${key} renders subject + html`, () => {
      expect(out.subject).toBeTruthy();
      expect(out.html).toContain("<html");
    });
    it(`${key} contains the disclaimer`, () => {
      expect(out.html).toContain(DISCLAIMER_TEXT);
    });
    it(`${key} contains the brand name (from data)`, () => {
      expect(`${out.subject} ${out.html}`).toContain(BRAND);
    });
    it(`${key} uses only absolute URLs`, () => {
      expect(out.html).not.toContain('href="/');
    });
    it(`${key} contains the current year`, () => {
      expect(out.html).toContain(YEAR);
    });
  }
});

describe("email templates — content rules", () => {
  it("analysis-ready leaks no parameter names/values", () => {
    const html = rendered.find((r) => r.key === "analysis-ready")!.out.html;
    for (const token of ["mg/dL", "g/dL", "Hemoglobin", "LDL"]) {
      expect(html).not.toContain(token);
    }
  });
  it("account-deleted has no CTA button or resubscribe link", () => {
    const html = rendered.find((r) => r.key === "account-deleted")!.out.html;
    expect(html).not.toContain("<a ");
    expect(/resubscribe/i.test(html)).toBe(false);
  });
  it("subscription-cancelled has no guilt language", () => {
    const html = rendered.find((r) => r.key === "subscription-cancelled")!.out.html;
    expect(/miss you|come back|don't go/i.test(html)).toBe(false);
  });
  it("no template hardcodes the real product name", () => {
    const dir = join(process.cwd(), "lib", "email", "templates");
    for (const f of readdirSync(dir)) {
      const src = readFileSync(join(dir, f), "utf8");
      expect(src).not.toContain("AI HealthLens");
    }
  });
});

describe("email escaping / name fallback (edge)", () => {
  it("escapes HTML in the display name (no XSS)", () => {
    const out = welcome.render({ brand: BRAND, appUrl: APP, name: "<script>alert(1)</script>" });
    // OVERNIGHT copy: the name is interpolated (escaped) into the subject; the
    // body no longer echoes it, so no raw script reaches either surface.
    expect(out.subject).toContain("&lt;script&gt;");
    expect(out.subject).not.toContain("<script>alert(1)</script>");
    expect(out.html).not.toContain("<script>alert(1)</script>");
    expect(escapeHtml("a & b")).toBe("a &amp; b");
  });
  it("name fallback: displayName → email prefix → 'there'", () => {
    expect(resolveName("Sam", "sam@x.com")).toBe("Sam");
    expect(resolveName(undefined, "a@b.com")).toBe("a");
    expect(resolveName(null, null)).toBe("there");
  });
});

describe("send() — never throws", () => {
  it("missing RESEND_API_KEY → { success:false }", async () => {
    const { send } = await import("@/lib/email/send");
    const saved = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    const r = await send({ to: "a@b.com", subject: "s", html: "h", template: "welcome" });
    expect(r.success).toBe(false);
    if (saved) process.env.RESEND_API_KEY = saved;
  });
  it("send failure (mocked) → { success:false }, not a throw", async () => {
    const { send } = await import("@/lib/email/send");
    process.env.RESEND_API_KEY = "re_test_key";
    const r = await send({ to: "a@b.com", subject: "s", html: "h", template: "welcome" });
    expect(r.success).toBe(false);
  });
});

describe("internal email API — auth", () => {
  function req(headers: Record<string, string>, body: unknown) {
    return new NextRequest("http://localhost/api/email/send", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  }

  it("no secret → 401", async () => {
    const { POST } = await import("@/app/api/email/send/route");
    const res = await POST(req({}, { template: "welcome", to: "a@b.com", data: {} }));
    expect(res.status).toBe(401);
  });
  it("wrong secret → 401", async () => {
    const { POST } = await import("@/app/api/email/send/route");
    const res = await POST(req({ "x-internal-secret": "nope" }, { template: "welcome", to: "a@b.com" }));
    expect(res.status).toBe(401);
  });
  it("unknown template → 400", async () => {
    const { POST } = await import("@/app/api/email/send/route");
    const secret = process.env.INTERNAL_API_SECRET!;
    const res = await POST(req({ "x-internal-secret": secret }, { template: "nope", to: "a@b.com" }));
    expect(res.status).toBe(400);
  });
});
