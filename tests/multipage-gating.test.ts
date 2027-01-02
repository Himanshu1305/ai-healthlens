/**
 * tests/multipage-gating.test.ts — Phase 10: tell the user, and gate multi-page
 * properly.
 *
 * 10.1 The upload page must explain multi-page capture.
 * 10.2 The free-tier limit counts a multi-page upload as ONE report — the upload
 *      route inserts exactly one report row per POST regardless of page count, so
 *      the count the gate reads (reports where status <> 'failed') rises by one.
 * 10.3 A multi-image upload is ONE upload for the application rate limiter.
 *
 * The end-to-end "count went up by ONE, not N" is proven in the journey e2e; here
 * we lock the invariants the gate and the route rely on.
 */
import { vi, describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import enMessages from "@/locales/en.json";
import { evaluateUploadGate } from "@/lib/upload/gate";
import { validateUploadSet, MAX_PAGES } from "@/lib/upload/validation";
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));


describe("multipage gating — 10.1 the upload page explains multi-page capture", () => {
  it("the multi-page hint exists and mentions pages and the PDF option", () => {
    const hint = enMessages.upload.multipageHint.toLowerCase();
    expect(hint).toMatch(/page/);
    expect(hint).toMatch(/pdf/);
    // It frames capture-per-page and reading them as one report.
    expect(hint).toMatch(/one report|together/);
  });
});

describe("multipage gating — 10.2 a multi-page upload counts as ONE report", () => {
  it("a free user with no report this month may upload (a 10-page report is one)", () => {
    // The gate reads a COUNT OF REPORT ROWS, not pages. A free user with no report
    // this month may upload whether that upload is 1 page or 10.
    expect(evaluateUploadGate("free", 0).allowed).toBe(true);
  });

  it("a free user AT the limit is gated regardless of the page count", () => {
    const gate = evaluateUploadGate("free", 2); // free maxReports = 2
    expect(gate.allowed).toBe(false);
    expect(gate.body?.error).toBe("report_limit_reached");
  });

  it("the upload route inserts exactly ONE report row per POST (source invariant)", () => {
    // Guard: the multi-page upload uploads N files but must create ONE report.
    const src = readFileSync(join(process.cwd(), "app/api/reports/route.ts"), "utf8");
    const reportInserts = src.match(/\.from\("reports"\)\s*\.insert\(/g) ?? [];
    expect(reportInserts.length).toBe(1);
    // And it loops the FILES for upload, not the reports.
    expect(src).toMatch(/for \(let i = 0; i < files\.length; i\+\+\)/);
  });
});

describe("multipage gating — 10.3 a multi-image upload is ONE upload (rate limit)", () => {
  it("the rate limiter runs once per POST, before any report is created (source invariant)", () => {
    const src = readFileSync(join(process.cwd(), "app/api/reports/route.ts"), "utf8");
    const rlCalls = src.match(/checkUploadRateLimit\(/g) ?? [];
    expect(rlCalls.length).toBe(1); // one check per request, not per page
    // The rate-limit check precedes the report insert in the source order.
    expect(src.indexOf("checkUploadRateLimit(")).toBeLessThan(
      src.indexOf('.from("reports")\n      .insert('),
    );
  });
});

describe("multipage gating — edge", () => {
  it("a ten-page set is one valid upload; an eleventh page is rejected", () => {
    const ten = Array.from({ length: MAX_PAGES }, () => ({ type: "image/jpeg", size: 1e6, name: "p" }));
    expect(validateUploadSet(ten)).toEqual({ ok: true, count: MAX_PAGES });
    const eleven = [...ten, { type: "image/jpeg", size: 1e6, name: "p" }];
    expect(validateUploadSet(eleven)).toEqual({ ok: false, reason: "too_many" });
  });
});
