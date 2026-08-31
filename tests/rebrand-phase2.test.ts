import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { brand } from "@/lib/brand";
import * as accountDeleted from "@/lib/email/templates/account-deleted";
import * as analysisReady from "@/lib/email/templates/analysis-ready";
import * as passwordReset from "@/lib/email/templates/password-reset";
// FIXES4 2.5: plan-cancelled/plan-upgraded removed as orphans; the real
// lifecycle templates are subscription-cancelled / subscription-activated.
import * as subscriptionCancelled from "@/lib/email/templates/subscription-cancelled";
import * as subscriptionActivated from "@/lib/email/templates/subscription-activated";
import * as reportSaved from "@/lib/email/templates/report-saved";
import * as retestReminder from "@/lib/email/templates/retest-reminder";
import * as welcome from "@/lib/email/templates/welcome";

const root = join(__dirname, "..");
const OLD = /AI HealthLens/i;

// Superset of every template's data fields; extra fields are ignored by each render.
const data = {
  brand: brand.name,
  appUrl: brand.deployedUrl,
  reportUrl: `${brand.deployedUrl}/results/1`,
  resetUrl: `${brand.deployedUrl}/reset`,
  summary: "11 of 14 results within range",
  accessUntil: "2026-09-01",
  planName: "Pro",
  lastReportDate: "2026-06-01",
  name: "Asha",
  email: "asha@example.com",
} as const;

const templates = {
  accountDeleted,
  analysisReady,
  passwordReset,
  subscriptionCancelled,
  subscriptionActivated,
  reportSaved,
  retestReminder,
  welcome,
};

describe("phase 2 (rebrand) — locales/en.json", () => {
  const raw = readFileSync(join(root, "locales", "en.json"), "utf8");

  it("parses as valid JSON", () => {
    expect(() => JSON.parse(raw)).not.toThrow();
  });

  it("contains zero occurrences of the old brand (any case)", () => {
    expect(OLD.test(raw)).toBe(false);
    expect(raw.toLowerCase()).not.toContain("aihealthlens");
  });

  it("interpolating the {brand} placeholder yields ReadMyReport", () => {
    const json = JSON.parse(raw) as { disclaimer: { body: string } };
    const rendered = json.disclaimer.body.replaceAll("{brand}", brand.name);
    expect(rendered).toContain("ReadMyReport");
    expect(OLD.test(rendered)).toBe(false);
  });
});

describe("phase 2 (rebrand) — email templates render the brand from data", () => {
  for (const [key, mod] of Object.entries(templates)) {
    it(`${key} renders ReadMyReport and never the old brand`, () => {
      const { subject, html } = (mod as { render: (d: unknown) => { subject: string; html: string } }).render(data);
      expect(html).toContain("ReadMyReport");
      expect(OLD.test(html)).toBe(false);
      expect(OLD.test(subject)).toBe(false);
    });
  }

  it("edge: a missing name still renders (falls back to 'there', no crash)", () => {
    // Welcome copy was finalised in the branding session (BRANDING B3): the
    // greeting is now "You're in, <name>." The fallback name is still "there".
    const { html } = welcome.render({ ...data, name: null, email: null });
    expect(html).toContain("You're in, there.");
    expect(html).not.toContain("undefined");
    expect(html).toContain("ReadMyReport");
  });
});

describe("phase 2 (rebrand) — no hardcoded old brand in source", () => {
  it("lib/email/ source files contain no old-brand strings", () => {
    const dir = join(root, "lib", "email");
    const walk = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) => {
        const p = join(d, e.name);
        return e.isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : [];
      });
    for (const f of walk(dir)) {
      const src = readFileSync(f, "utf8");
      expect(OLD.test(src), f).toBe(false);
      expect(src.toLowerCase().includes("aihealthlens"), f).toBe(false);
    }
  });
});
