/**
 * tests/ratelimit-message.test.ts — Phase 2: the calm, user-facing rate-limit
 * message + the response→message mapping.
 *
 * The message must be calm and actionable, never framed as a punishment — most
 * people who hit it are retrying a failed upload, not attacking. It must be
 * DISTINCT from the free-tier plan-limit message, and it must never use blaming
 * or alarming words.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  uploadErrorKindForStatus,
  rateLimitMessage,
} from "@/lib/upload/upload-error";

const en = JSON.parse(readFileSync(join(process.cwd(), "locales/en.json"), "utf8"));
const upload = en.upload as Record<string, string>;

// The tone we refuse: nothing that reads as blame or a punishment.
const BANNED_TONE = ["abuse", "blocked", "banned", "violation", "suspended", "denied", "forbidden"];

function longestSentenceWordCount(s: string): number {
  return Math.max(
    ...s
      .split(/(?<=[.!?])\s+/)
      .map((sent) => sent.trim().split(/\s+/).filter(Boolean).length),
  );
}

describe("rate-limit message — status → kind mapping (positive)", () => {
  it("429 → 'rate' (the rate limit), a DISTINCT kind from the plan limit", () => {
    expect(uploadErrorKindForStatus(429)).toBe("rate");
  });
  it("402 → 'limit' (the free-tier plan limit), never conflated with 'rate'", () => {
    expect(uploadErrorKindForStatus(402)).toBe("limit");
    expect(uploadErrorKindForStatus(402)).not.toBe(uploadErrorKindForStatus(429));
  });
  it("any other non-2xx → generic 'upload'", () => {
    expect(uploadErrorKindForStatus(500)).toBe("upload");
    expect(uploadErrorKindForStatus(415)).toBe("upload");
    expect(uploadErrorKindForStatus(413)).toBe("upload");
  });
});

describe("rate-limit message — retry-aware selection (positive)", () => {
  it("shows the specific wait when the server sent a retry time", () => {
    expect(rateLimitMessage(30)).toEqual({ key: "upload.errorRateWait", params: { seconds: 30 } });
    expect(rateLimitMessage(0.4)).toEqual({ key: "upload.errorRateWait", params: { seconds: 1 } });
  });
  it("falls back to the calm generic message when no retry time is available", () => {
    expect(rateLimitMessage()).toEqual({ key: "upload.errorRate" });
    expect(rateLimitMessage(null)).toEqual({ key: "upload.errorRate" });
    expect(rateLimitMessage(0)).toEqual({ key: "upload.errorRate" });
  });
});

describe("rate-limit message — copy is present and calm (positive)", () => {
  it("both the generic and the wait message exist and are non-empty", () => {
    expect(upload.errorRate?.length).toBeGreaterThan(0);
    expect(upload.errorRateWait?.length).toBeGreaterThan(0);
  });
  it("the wait message interpolates {seconds}", () => {
    expect(upload.errorRateWait).toContain("{seconds}");
  });
  it("the copy is short (S1: no sentence over 25 words) and second-person", () => {
    for (const key of ["errorRate", "errorRateWait"] as const) {
      expect(longestSentenceWordCount(upload[key]), key).toBeLessThanOrEqual(25);
      expect(upload[key].toLowerCase(), key).toContain("you");
    }
  });
  it("asks the person to wait and retry (actionable, not a dead end)", () => {
    for (const key of ["errorRate", "errorRateWait"] as const) {
      expect(upload[key].toLowerCase(), key).toMatch(/wait/);
      expect(upload[key].toLowerCase(), key).toMatch(/try again/);
    }
  });
});

describe("rate-limit message — never punitive (negative)", () => {
  it("uses none of the blaming / alarming words", () => {
    for (const key of ["errorRate", "errorRateWait"] as const) {
      const lower = upload[key].toLowerCase();
      for (const word of BANNED_TONE) {
        expect(lower, `${key} contains "${word}"`).not.toContain(word);
      }
    }
  });
  it("is DISTINCT from the free-tier plan-limit message (not the same string)", () => {
    expect(upload.errorRate).not.toBe(upload.errorLimit);
    expect(upload.errorRateWait).not.toBe(upload.errorLimit);
  });
});
