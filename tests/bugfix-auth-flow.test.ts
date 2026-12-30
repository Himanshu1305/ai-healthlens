/**
 * tests/bugfix-auth-flow.test.ts — BUG 2 (confirmation link error) and BUG 3
 * (post-upload "couldn't load this report"). Both are pure decisions:
 *   - decideCallbackRedirect: what the email-confirmation callback shows.
 *   - decideResultsView: what /results/[id] renders before ownership gating.
 */
import { describe, it, expect } from "vitest";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { decideResultsView } from "@/lib/results/access";

describe("bugfix-auth-flow: confirmation callback (positive)", () => {
  it("a valid confirmation code lands a returning user on their target", () => {
    expect(
      decideCallbackRedirect({
        code: "abc",
        next: "/dashboard",
        exchangeOk: true,
        profileExists: true,
        confirmationContext: true,
      }),
    ).toBe("/dashboard");
  });

  it("a valid confirmation for a new user lands on the dashboard; consent waits for the first upload (30 Dec 2026)", () => {
    expect(
      decideCallbackRedirect({
        code: "abc",
        next: "/dashboard",
        exchangeOk: true,
        profileExists: false,
        confirmationContext: true,
      }),
    ).toBe("/dashboard");
    expect(
      decideCallbackRedirect({
        code: "abc",
        next: "/upload",
        exchangeOk: true,
        profileExists: false,
        confirmationContext: true,
      }),
    ).toBe("/consent?next=%2Fupload");
  });
});

describe("bugfix-auth-flow: confirmation callback (negative — calm, never alarming)", () => {
  it("an expired/failed confirmation shows the calm 'email confirmed' message, NOT the auth error", () => {
    const target = decideCallbackRedirect({
      code: "abc",
      next: "/dashboard",
      exchangeOk: false,
      profileExists: false,
      confirmationContext: true,
    });
    expect(target).toBe("/login?message=email_confirmed");
    expect(target).not.toContain("error=auth_failed");
  });

  it("a bare callback with no credential is still a genuine failure", () => {
    expect(
      decideCallbackRedirect({
        code: null,
        next: "/dashboard",
        exchangeOk: false,
        profileExists: false,
        confirmationContext: false,
      }),
    ).toBe("/login?error=auth_failed");
  });
});

describe("bugfix-auth-flow: confirmation callback (edge)", () => {
  it("a link clicked twice does not error the second time", () => {
    // Second click: the one-time code is already spent → exchange fails, but the
    // account is confirmed, so the message is calm, not an error.
    expect(
      decideCallbackRedirect({
        code: "already-used",
        next: "/dashboard",
        exchangeOk: false,
        profileExists: true,
        confirmationContext: true,
      }),
    ).toBe("/login?message=email_confirmed");
  });

  it("an already-confirmed account that re-establishes a session signs in", () => {
    expect(
      decideCallbackRedirect({
        code: "abc",
        next: "/dashboard",
        exchangeOk: true,
        profileExists: true,
        confirmationContext: true,
      }),
    ).toBe("/dashboard");
  });
});

describe("bugfix-auth-flow: post-upload results view (positive)", () => {
  it("a queued report renders the processing screen", () => {
    expect(
      decideResultsView({
        reportExists: true,
        status: "queued",
        isOwnedReport: true,
        isOwner: true,
        processingHint: true,
      }),
    ).toBe("processing");
  });

  it("a complete owned report renders results", () => {
    expect(
      decideResultsView({
        reportExists: true,
        status: "complete",
        isOwnedReport: true,
        isOwner: true,
        processingHint: false,
      }),
    ).toBe("results");
  });
});

describe("bugfix-auth-flow: post-upload results view (negative — must not mask real errors)", () => {
  it("a genuinely missing report is 404, NOT the processing screen", () => {
    expect(
      decideResultsView({
        reportExists: false,
        status: null,
        isOwnedReport: false,
        isOwner: false,
        processingHint: false,
      }),
    ).toBe("not_found");
  });

  it("a failed report renders the failure state (not masked as processing)", () => {
    expect(
      decideResultsView({
        reportExists: true,
        status: "failed",
        isOwnedReport: true,
        isOwner: true,
        processingHint: false,
      }),
    ).toBe("failed");
  });

  it("a complete report belonging to someone else is forbidden", () => {
    expect(
      decideResultsView({
        reportExists: true,
        status: "complete",
        isOwnedReport: true,
        isOwner: false,
        processingHint: false,
      }),
    ).toBe("forbidden");
  });
});

describe("bugfix-auth-flow: post-upload results view (edge)", () => {
  it("a report one second after creation (session read racing) shows processing, not forbidden", () => {
    // owner_id is set but the session read hasn't resolved (isOwner false) — a
    // still-processing report must NOT throw forbidden. THIS is the BUG 3 case.
    expect(
      decideResultsView({
        reportExists: true,
        status: "queued",
        isOwnedReport: true,
        isOwner: false,
        processingHint: true,
      }),
    ).toBe("processing");
  });

  it("our own post-upload redirect shows processing even if the row lags a beat", () => {
    expect(
      decideResultsView({
        reportExists: false,
        status: null,
        isOwnedReport: false,
        isOwner: false,
        processingHint: true,
      }),
    ).toBe("processing");
  });

  it("a still-processing anonymous report shows processing", () => {
    expect(
      decideResultsView({
        reportExists: true,
        status: "extracting",
        isOwnedReport: false,
        isOwner: false,
        processingHint: false,
      }),
    ).toBe("processing");
  });
});
