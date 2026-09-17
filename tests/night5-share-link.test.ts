/**
 * tests/night5-share-link.test.ts — NIGHT5 Task 20. The shareable doctor link's
 * pure logic: 72-hour expiry, valid/expired/not-found decisions, token validation,
 * URL + WhatsApp message building.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import {
  SHARE_LINK_TTL_HOURS,
  shareLinkExpiry,
  decideSharedLink,
  isValidShareToken,
  buildShareUrl,
  whatsappShareMessage,
} from "@/lib/share/token";

const T0 = "2026-09-14T00:00:00.000Z";
const hoursAfter = (h: number) => new Date(new Date(T0).getTime() + h * 3600 * 1000).toISOString();

describe("NIGHT5 Task 20 — shareable link logic", () => {
  it("POSITIVE: expiry is exactly 72 hours after creation", () => {
    expect(SHARE_LINK_TTL_HOURS).toBe(72);
    expect(shareLinkExpiry(T0)).toBe(hoursAfter(72));
  });

  it("POSITIVE: a token accessed within 72h is valid", () => {
    const exp = shareLinkExpiry(T0);
    expect(decideSharedLink({ found: true, expiresAtISO: exp, nowISO: T0 })).toBe("valid");
    expect(decideSharedLink({ found: true, expiresAtISO: exp, nowISO: hoursAfter(1) })).toBe("valid");
    expect(decideSharedLink({ found: true, expiresAtISO: exp, nowISO: hoursAfter(71.9) })).toBe("valid");
  });

  it("EDGE: exactly at 72h it is expired; at 73h expired", () => {
    const exp = shareLinkExpiry(T0);
    expect(decideSharedLink({ found: true, expiresAtISO: exp, nowISO: hoursAfter(72) })).toBe("expired");
    expect(decideSharedLink({ found: true, expiresAtISO: exp, nowISO: hoursAfter(73) })).toBe("expired");
  });

  it("NEGATIVE: an unknown token (or absent table) is not_found, never a crash", () => {
    expect(decideSharedLink({ found: false, nowISO: T0 })).toBe("not_found");
    expect(decideSharedLink({ found: true, expiresAtISO: null, nowISO: T0 })).toBe("not_found");
    expect(decideSharedLink({ found: true, expiresAtISO: "not-a-date", nowISO: T0 })).toBe("not_found");
  });

  it("EDGE: token format validation (UUID v4 shape) gates any DB hit", () => {
    expect(isValidShareToken("3f2504e0-4f89-41d3-9a0c-0305e82c3301")).toBe(true);
    expect(isValidShareToken("not-a-token")).toBe(false);
    expect(isValidShareToken("")).toBe(false);
    expect(isValidShareToken("../../etc/passwd")).toBe(false);
  });

  it("POSITIVE: URL + WhatsApp message build correctly (encoded)", () => {
    const url = buildShareUrl("https://readmyreport.com/", "abc");
    expect(url).toBe("https://readmyreport.com/share/abc");
    const wa = whatsappShareMessage(url);
    expect(wa.startsWith("https://wa.me/?text=")).toBe(true);
    expect(wa).toContain(encodeURIComponent(url));
    expect(decodeURIComponent(wa)).toContain("blood test summary for our appointment");
  });
});
