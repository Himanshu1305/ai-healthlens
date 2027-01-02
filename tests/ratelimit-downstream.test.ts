/**
 * tests/ratelimit-downstream.test.ts — Phase 3: downstream safety of the rate
 * limit.
 *
 * A rate-limited request must be inert downstream: it happens BEFORE any report
 * row is created, so it never triggers the pipeline (no Gemini call) and never
 * writes usage_events (nothing happened yet — there is nothing to meter).
 *
 * These are SOURCE-LEVEL invariants (the behavioural proof — blocked → no upload,
 * no insert — lives in ratelimit-upload.test.ts). They guard against a future
 * edit that meters or writes usage before the rate gate.
 */
import { vi, describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));


const routeSrc = readFileSync(
  join(process.cwd(), "app/api/reports/route.ts"),
  "utf8",
);

describe("rate-limit downstream — the upload route never meters usage itself", () => {
  it("app/api/reports/route.ts writes no usage_events (metering is the pipeline's job, post-INSERT)", () => {
    expect(routeSrc).not.toMatch(/usage_events/);
  });
});

describe("rate-limit downstream — the 429 gate precedes report creation", () => {
  it("the rate-limit check and its 429 return come BEFORE the reports INSERT", () => {
    const gateIdx = routeSrc.indexOf("checkUploadRateLimit");
    const status429Idx = routeSrc.indexOf("429");
    const insertIdx = routeSrc.search(/\.from\("reports"\)\s*\n?\s*\.insert/);
    expect(gateIdx).toBeGreaterThan(-1);
    expect(status429Idx).toBeGreaterThan(-1);
    expect(insertIdx).toBeGreaterThan(-1);
    // A blocked request returns at the 429 before ever reaching the INSERT that
    // triggers the pipeline webhook — so no pipeline, no Gemini, no metering.
    expect(gateIdx).toBeLessThan(insertIdx);
    expect(status429Idx).toBeLessThan(insertIdx);
  });
});
