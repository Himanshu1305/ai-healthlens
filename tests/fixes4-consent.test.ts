/**
 * FIXES4 Phase 5 — privacy consents at signup (finding G, part two).
 *
 * The consent screen already existed but was SKIPPED: the callback routed to
 * /consent only when `!profileExists`, and it waits for the profiles trigger, so
 * profileExists is already true for a new user. The fix routes on whether consent
 * was actually RECORDED. Consents are never pre-ticked (S3); analysis is required.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import {
  isConsentValid,
  recordConsents,
  hasCompletedOnboardingConsent,
} from "@/lib/consent/write";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

describe("FIXES4 P5 positive: consent is presented at signup and recorded", () => {
  it("a user who has NOT recorded consent is routed to /consent before an upload (30 Dec 2026: asked at first upload)", () => {
    const target = decideCallbackRedirect({
      code: "c", next: "/upload", exchangeOk: true, profileExists: true, consentComplete: false,
    });
    expect(target).toBe("/consent?next=%2Fupload");
  });

  it("consentComplete overrides the broken profileExists proxy (new user, profile exists)", () => {
    // This is the exact production bug: profileExists true (trigger ran) but the
    // user has not consented — they must still see /consent.
    expect(
      decideCallbackRedirect({ code: "c", next: "/upload", exchangeOk: true, profileExists: true, consentComplete: false }),
    ).toContain("/consent");
    // Once recorded, they proceed.
    expect(
      decideCallbackRedirect({ code: "c", next: "/dashboard", exchangeOk: true, profileExists: true, consentComplete: true }),
    ).toBe("/dashboard");
  });

  it("records all three decisions with a granted_at timestamp for granted purposes", async () => {
    const rows: Record<string, unknown>[] = [];
    const versions = [
      { id: "v-analysis", purpose: "analysis" },
      { id: "v-long", purpose: "longitudinal_storage" },
      { id: "v-email", purpose: "email" },
    ];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client: any = {
      from() {
        return {
          upsert(payload: unknown) {
            if (Array.isArray(payload)) rows.push(...(payload as Record<string, unknown>[]));
            return Promise.resolve({ error: null });
          },
          select() {
            return { eq() { return this; }, in: async () => ({ data: versions, error: null }) };
          },
        };
      },
    };
    await recordConsents(client, "u1", { analysis: true, longitudinal_storage: false, email: true });
    const analysis = rows.find((r) => r.consent_version_id === "v-analysis")!;
    expect(analysis.granted).toBe(true);
    expect(analysis.granted_at).toBeTruthy();
    const long = rows.find((r) => r.consent_version_id === "v-long")!;
    expect(long.granted).toBe(false);
    expect(long.revoked_at).toBeTruthy(); // declining is recorded honestly
  });
});

describe("FIXES4 P5 negative (critical)", () => {
  it("no consent is pre-ticked (each checkbox initialises unchecked)", () => {
    const form = read("components/ConsentForm.tsx");
    // Three independent states, all initialised false — never useState(true).
    const falses = form.match(/useState\(false\)/g) ?? [];
    expect(falses.length).toBeGreaterThanOrEqual(3);
    expect(form).not.toMatch(/useState\(true\)/);
    // The checkbox reflects its state, never a hardcoded checked.
    expect(form).toContain("checked={checked}");
  });

  it("signup cannot complete without the analysis consent", () => {
    expect(isConsentValid({ analysis: false, longitudinal_storage: true, email: true })).toBe(false);
    expect(isConsentValid({ analysis: true })).toBe(true);
  });

  it("hasCompletedOnboardingConsent is false with no granted analysis row (shows consent)", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const empty: any = { from: () => ({ select: () => ({ eq: async () => ({ data: [] }) }) }) };
    expect(await hasCompletedOnboardingConsent(empty, "u")).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const granted: any = {
      from: () => ({
        select: () => ({ eq: async () => ({ data: [{ granted: true, consent_versions: { purpose: "analysis" } }] }) }),
      }),
    };
    expect(await hasCompletedOnboardingConsent(granted, "u")).toBe(true);
  });
});

describe("FIXES4 P5 edge", () => {
  it("an already-consented (returning) user is NOT re-prompted", () => {
    expect(
      decideCallbackRedirect({ code: "c", next: "/dashboard", exchangeOk: true, profileExists: true, consentComplete: true }),
    ).toBe("/dashboard");
  });

  it("declining a non-required consent is possible and handled (recorded false)", () => {
    // isConsentValid only requires analysis; the other two may be declined.
    expect(isConsentValid({ analysis: true, longitudinal_storage: false, email: false })).toBe(true);
  });
});
