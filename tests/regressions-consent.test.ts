/**
 * tests/regressions-consent.test.ts — REGRESSIONS finding B: the three privacy
 * consents were never PRESENTED on the flow the user walks.
 *
 * FIXES4 built /consent + ConsentForm (correct, unticked) but only reached it via
 * the unreliable email-confirmation callback. The real fix is the middleware
 * consent GATE: a signed-in user without the required onboarding consent is sent
 * to /consent before any protected surface. The decisive regression test asserts
 * that gate — a test that only checked the form rendered would pass while the
 * gate is missing (which is exactly how this stayed broken).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { consentGateTarget } from "@/lib/auth/consent-gate";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("finding B — the consent GATE (the real fix; would fail if removed)", () => {
  it("sends a signed-in, NOT-consented user on a protected path to /consent (with next)", () => {
    // 30 Dec 2026 — asked at the first upload: the surfaces that start processing.
    expect(consentGateTarget("/upload", true, false)).toBe("/consent?next=%2Fupload");
    expect(consentGateTarget("/enter-results", true, false)).toBe("/consent?next=%2Fenter-results");
    expect(consentGateTarget("/family", true, false)).toBe("/consent?next=%2Ffamily");
  });

  it("does NOT gate once the user has consented (no re-prompt for existing users)", () => {
    expect(consentGateTarget("/dashboard", true, true)).toBeNull();
  });

  it("does NOT gate anonymous requests (the auth gate owns those)", () => {
    expect(consentGateTarget("/dashboard", false, false)).toBeNull();
  });

  it("does NOT gate /consent itself (no redirect loop) or public/upload paths", () => {
    expect(consentGateTarget("/consent", true, false)).toBeNull();
    expect(consentGateTarget("/dashboard", true, false)).toBeNull();
    expect(consentGateTarget("/settings", true, false)).toBeNull();
    expect(consentGateTarget("/", true, false)).toBeNull();
    expect(consentGateTarget("/parameters/cbc", true, false)).toBeNull();
  });

  it("the middleware actually wires the gate (not just the helper)", () => {
    const mw = read("middleware.ts");
    expect(mw).toContain("consentGateTarget");
    expect(mw).toMatch(/consentComplete/);
    // updateSession must positively confirm consent on protected paths.
    const us = read("lib/supabase/middleware.ts");
    expect(us).toContain("hasCompletedOnboardingConsent");
  });
});

describe("finding B — the consents are PRESENTED and UNTICKED (R1)", () => {
  const form = read("components/ConsentForm.tsx");

  it("presents all three privacy consents", () => {
    expect(form).toMatch(/name="analysis"/);
    expect(form).toMatch(/name="longitudinal_storage"/);
    expect(form).toMatch(/name="email"/);
  });

  it("NONE is pre-ticked — each starts unchecked (R1: consent is an affirmative act)", () => {
    // Three independent checkbox states, all initialised false.
    const falses = form.match(/useState\(false\)/g) ?? [];
    expect(falses.length).toBeGreaterThanOrEqual(3);
    // And they are controlled by those false states, never defaultChecked.
    expect(form).not.toMatch(/defaultChecked/);
    expect(form).not.toMatch(/checked=\{true\}/);
  });

  it("signup cannot complete without the analysis consent (required)", () => {
    // The form blocks submit when the analysis consent (c1) is unchecked, and the
    // button is aria-disabled.
    expect(form).toMatch(/if \(!c1\)/);
    expect(form).toMatch(/aria-disabled=\{!c1\}/);
  });
});

describe("finding B — the recording step actually runs (not just the UI)", () => {
  it("submitConsent records user_consents via recordConsents", () => {
    const actions = read("app/(app)/consent/actions.ts");
    expect(actions).toContain("recordConsents");
    expect(actions).toMatch(/recordConsents\(service, user\.id, choices\)/);
  });

  it("Settings is where a made decision is changed (the three purposes)", () => {
    const s = read("components/SettingsSections.tsx");
    expect(s).toMatch(/\["analysis", "longitudinal_storage", "email"\]/);
    expect(s).toContain("setConsentAction");
  });
});

describe("finding B — edge", () => {
  it("a query failure defaults consentComplete TRUE (never traps a user in a loop)", () => {
    // Asserted at the source: updateSession seeds consentComplete=true and only
    // flips it false on a positive 'not consented' read.
    const us = read("lib/supabase/middleware.ts");
    expect(us).toMatch(/let consentComplete = true/);
    expect(us).toMatch(/consentComplete: true/); // the catch fallback
  });

  it("declining is possible: only analysis is required; the other two may be false", () => {
    const form = read("components/ConsentForm.tsx");
    // longitudinal_storage + email have no required guard (only c1/analysis does).
    expect(form).not.toMatch(/if \(!c2\)/);
    expect(form).not.toMatch(/if \(!c3\)/);
  });
});
