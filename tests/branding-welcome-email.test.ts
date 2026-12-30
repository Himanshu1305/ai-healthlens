import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render as welcome } from "@/lib/email/templates/welcome";
import { htmlToText } from "@/lib/email/util";
import { brand } from "@/lib/brand";

/**
 * Phase 3 (branding) — the welcome email. Copy is final (B3). It fires on email
 * CONFIRMATION, never on signup. Fully comprehensible with images off (B6).
 * Compliance (B7): Reply-To, a plain-text alternative, a deliberate preheader.
 */
const ROOT = process.cwd();
const APP = "https://readmyreport.com";

const BANNED = [
  "never leaves your device",
  "zero-knowledge",
  "zero knowledge",
];
const DIAGNOSIS = /\b(diagnos|\bcure\b|prescrib|prescription|dosage)\b/i;

/** Every href/src in an HTML string. */
function urls(html: string): string[] {
  return [...html.matchAll(/(?:href|src)=["']([^"']+)["']/g)].map((m) => m[1]);
}

function stripImages(html: string): string {
  return html.replace(/<img\b[^>]*>/gi, "");
}

const rendered = welcome({ brand: brand.name, appUrl: APP, name: "Asha", email: "asha@example.com" });

describe("welcome email — positive", () => {
  it("renders with the name in the subject and the brand welcome opener", () => {
    expect(rendered.subject).toBe("Welcome to ReadMyReport, Asha");
    expect(rendered.html).toContain("Welcome to ReadMyReport.");
    // The OVERNIGHT final copy — spot-check the distinctive new lines.
    expect(rendered.html).toContain("Thanks for signing up");
    expect(rendered.html).toContain("we never use it to train anything");
  });

  it("the CTA links to the absolute upload URL", () => {
    expect(rendered.html).toContain(`href="${APP}/upload"`);
  });

  it("the tagline appears in the footer", () => {
    expect(rendered.html).toContain(brand.tagline);
  });

  it("the logo <img> uses the PNG at an absolute URL, with meaningful alt", () => {
    expect(rendered.html).toMatch(
      new RegExp(`<img[^>]*src=["']${APP}/logo-email\\.png["'][^>]*alt=["']ReadMyReport["']`),
    );
  });
});

describe("welcome email — negative (critical)", () => {
  it("does NOT fire on signup — the trigger is the confirmation callback, gated on a new account", () => {
    const callback = readFileSync(join(ROOT, "app/auth/callback/route.ts"), "utf8");
    // FIXES6: the confirmation callback triggers ensureWelcomeSent (the shared,
    // idempotent, always-logging sender), which also fires from the login action
    // so a confirmed user gets it even when the PKCE exchange fails. The
    // at-most-once welcome_email marker lives in the sender now. Never on signup.
    expect(callback).toContain("ensureWelcomeSent");
    const welcome = readFileSync(join(ROOT, "lib/email/welcome.ts"), "utf8");
    expect(welcome).toMatch(/action: "welcome_email"/);
    // No signup page/handler triggers the welcome email.
    const signup = readFileSync(join(ROOT, "app/signup/page.tsx"), "utf8");
    expect(signup).not.toContain("welcome");
  });

  it("contains no banned privacy/diagnosis language", () => {
    for (const b of BANNED) expect(rendered.html.toLowerCase()).not.toContain(b);
    expect(DIAGNOSIS.test(rendered.html)).toBe(false);
  });

  it("every URL is absolute (https or mailto) — no relative links", () => {
    for (const u of urls(rendered.html)) {
      expect(u, `relative URL: ${u}`).toMatch(/^(https:\/\/|mailto:)/);
    }
  });

  it("stripping every <img> leaves the email fully comprehensible (B6)", () => {
    const text = htmlToText(stripImages(rendered.html));
    expect(text).toContain("Welcome to ReadMyReport.");
    expect(text).toContain("Every result explained");
    expect(text).toContain("Analyse My Report");
    expect(text).toContain(brand.tagline);
    // The brand name still appears from the live <h1>, not the (removed) logo.
    expect(text).toContain("ReadMyReport");
  });
});

describe("welcome email — edge", () => {
  it("a non-ASCII name renders correctly in the subject", () => {
    const e = welcome({ brand: brand.name, appUrl: APP, name: "José 张", email: "j@example.com" });
    expect(e.subject).toBe("Welcome to ReadMyReport, José 张");
    expect(e.html).toContain("Welcome to ReadMyReport.");
  });

  it("a missing name falls back gracefully without rendering 'undefined'", () => {
    const e = welcome({ brand: brand.name, appUrl: APP, name: null, email: null });
    expect(e.subject).toBe("Welcome to ReadMyReport, there");
    expect(e.html).not.toContain("undefined");
  });

  it("a very long name does not throw and is included in the subject", () => {
    const long = "A".repeat(120);
    const e = welcome({ brand: brand.name, appUrl: APP, name: long, email: "x@example.com" });
    expect(e.subject).toContain(long);
  });

  it("the plain-text alternative conveys the same information as the HTML", () => {
    const text = htmlToText(rendered.html);
    expect(text).toContain("Welcome to ReadMyReport.");
    // During the Friends & Family beta (lib/beta.ts) the offer line changes.
    expect(text).toMatch(/Your first two reports are free|Every Pro feature is free until 31 January 2027/);
    expect(text).toContain(`${APP}/upload`); // CTA survives as a real link
    expect(text).not.toContain("<"); // no leftover markup
  });
});

describe("welcome email — compliance (B7)", () => {
  it("send() sets Reply-To to hello@readmyreport.com and always sends a text part", () => {
    const src = readFileSync(join(ROOT, "lib/email/send.ts"), "utf8");
    expect(src).toMatch(/replyTo:\s*brand\.supportEmail/);
    expect(brand.supportEmail).toBe("hello@readmyreport.com");
    expect(src).toMatch(/text:\s*plainText/);
    expect(src).toMatch(/htmlToText\(html\)/);
  });

  it("a deliberate preheader is set (not the logo alt or a stray link)", () => {
    // The hidden preheader span carries the deliberate ~90-char string.
    expect(rendered.html).toMatch(
      /display:none[^>]*>Thanks for signing up — (your first two reports are free|every Pro feature is free until 31 January 2027), every value explained in plain English\./,
    );
  });

  it("the manage-preferences (unsubscribe) link is present and absolute", () => {
    expect(rendered.html).toContain(`href="${APP}/settings"`);
  });

  it("a non-empty plain-text alternative can be derived", () => {
    expect(htmlToText(rendered.html).length).toBeGreaterThan(200);
  });

  it("greets by first name, shows the beta offer, and links the free tools (30 Dec 2026)", () => {
    const inBeta = welcome({ brand: brand.name, appUrl: APP, name: "Asha Rao", email: "a@example.com", now: new Date("2027-01-10T00:00:00Z") });
    expect(inBeta.html).toContain("Hi Asha,");
    expect(inBeta.html).toContain("Every Pro feature is free until 31 January 2027");
    for (const path of ["/calculators/biological-age", "/calculators", "/enter-results", "/meera", "/annual-blood-test-review", "/parents-health", "/languages"]) {
      expect(inBeta.html).toContain(`href="${APP}${path}"`);
    }
    expect(inBeta.html).toContain("PhenoAge");
    const after = welcome({ brand: brand.name, appUrl: APP, name: null, email: null, now: new Date("2027-02-02T00:00:00Z") });
    expect(after.html).toContain("Your first two reports are free.");
    expect(after.html).toContain("Hi there,");
  });
});
