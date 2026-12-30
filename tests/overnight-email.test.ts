/**
 * tests/overnight-email.test.ts — OVERNIGHT Phase 4: the welcome-email rewrite
 * (verbatim, N1) and the consent-label fix ("Email me my results" → "Email me
 * reminders"). The welcome still fires on CONFIRMATION and still logs (the EMAILS
 * fix must not regress).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { render as renderWelcome } from "@/lib/email/templates/welcome";
import { htmlToText } from "@/lib/email/util";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const locales = JSON.parse(read("locales/en.json")) as Record<string, Record<string, string>>;
const APP = "https://readmyreport.com";
// Rendered as after the Friends & Family beta (lib/beta.ts), when the standard copy returns.
const rendered = renderWelcome({ brand: "ReadMyReport", appUrl: APP, name: "Asha", email: "a@x.com", now: new Date("2027-02-15T00:00:00Z") });

describe("Phase 4 — positive: the new welcome copy + consent label", () => {
  it("the welcome template renders the final verbatim copy", () => {
    expect(rendered.subject).toBe("Welcome to ReadMyReport, Asha");
    expect(rendered.html).toContain("Welcome to ReadMyReport.");
    expect(rendered.html).toContain("Thanks for signing up — we're glad you're here.");
    expect(rendered.html).toContain("That's what we're here to fix.");
    expect(rendered.html).toContain("What you get");
    expect(rendered.html).toContain("compared against the range printed on your own report, not a generic one");
    expect(rendered.html).toContain("Your data stays yours");
    expect(rendered.html).toContain("we never use it to train anything");
    expect(rendered.html).toContain("Your first two reports are free.");
    expect(rendered.html).toContain("Analyse My Report");
    expect(rendered.html).toContain("2 free reports · No card needed · Results always visible");
  });

  it("'Email me reminders' + the new description appear on the consent screen and in Settings", () => {
    expect(locales.consent.c3Label).toBe("Email me reminders");
    expect(locales.consent.c3Desc).toBe("A gentle nudge when a retest is due. No marketing emails.");
    expect(locales.settings.purpose_email).toBe("Email me reminders");
  });

  it("the welcome still fires on CONFIRMATION and still logs its outcome", () => {
    const callback = read("app/auth/callback/route.ts");
    expect(callback).toContain("ensureWelcomeSent");
    const sender = read("lib/email/welcome.ts");
    expect(sender).toMatch(/action: "welcome_email"/); // the at-most-once marker
    expect(sender).toMatch(/\[welcome\] sent/);
    expect(sender).toMatch(/\[welcome\] send FAILED/);
  });
});

describe("Phase 4 — negative (critical)", () => {
  it("the OLD subject and opening line appear nowhere", () => {
    const welcomeSrc = read("lib/email/templates/welcome.ts");
    expect(welcomeSrc).not.toContain("You're in,");
    expect(rendered.subject).not.toContain("You're in");
    expect(rendered.html).not.toContain("You're in");
  });

  it("the old consent label 'Email me my results' appears nowhere in the locales", () => {
    const raw = read("locales/en.json");
    expect(raw).not.toContain("Email me my results");
    expect(raw).not.toContain("Email me my analysis results");
  });
});

describe("Phase 4 — edge", () => {
  it("a non-ASCII name renders in the subject", () => {
    const e = renderWelcome({ brand: "ReadMyReport", appUrl: APP, name: "José 张", email: "j@x.com" });
    expect(e.subject).toBe("Welcome to ReadMyReport, José 张");
  });
  it("a missing name falls back to 'there' without 'undefined'", () => {
    const e = renderWelcome({ brand: "ReadMyReport", appUrl: APP, name: null, email: null });
    expect(e.subject).toBe("Welcome to ReadMyReport, there");
    expect(e.html).not.toContain("undefined");
  });
  it("stripping every image leaves the email comprehensible", () => {
    const text = htmlToText(rendered.html.replace(/<img\b[^>]*>/gi, ""));
    expect(text).toContain("Welcome to ReadMyReport.");
    expect(text).toContain("Every result explained");
    expect(text).toContain("Analyse My Report");
    expect(text.length).toBeGreaterThan(200);
  });
});
