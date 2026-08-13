import { describe, it, expect } from "vitest";
import {
  encrypt,
  decrypt,
  encryptNumber,
  decryptNumber,
  isEncrypted,
} from "@/lib/crypto/fields";

describe("field encryption — positive", () => {
  const cases: Array<[string, string]> = [
    ["short string", "hello"],
    ["long string", "x".repeat(1200)],
    ["number as string", "123.45"],
    ["empty string", ""],
    ["special characters", `<>'"&{}[]:;`],
  ];
  for (const [label, plaintext] of cases) {
    it(`round-trips a ${label}`, () => {
      const ct = encrypt(plaintext);
      expect(isEncrypted(ct)).toBe(true);
      expect(decrypt(ct)).toBe(plaintext);
    });
  }

  const numbers = [0, 1.5, -3.7, 123456.789, 1e12, 0.0001];
  for (const n of numbers) {
    it(`round-trips number ${n}`, () => {
      const ct = encryptNumber(n);
      expect(decryptNumber(ct)).toBe(n);
    });
  }

  it("isEncrypted detects the v1 prefix", () => {
    expect(isEncrypted("v1:abc:def:ghi")).toBe(true);
    expect(isEncrypted("plain text")).toBe(false);
    expect(isEncrypted("")).toBe(false);
  });

  it("two encryptions of the same plaintext differ (random IV)", () => {
    const a = encrypt("same");
    const b = encrypt("same");
    expect(a).not.toBe(b);
    expect(decrypt(a)).toBe("same");
    expect(decrypt(b)).toBe("same");
  });
});

describe("field encryption — negative", () => {
  it("decrypt throws on a tampered tag", () => {
    const ct = encrypt("secret value");
    const parts = ct.split(":");
    // flip a character in the tag (part index 2)
    const tag = parts[2];
    const flipped = (tag[0] === "a" ? "b" : "a") + tag.slice(1);
    parts[2] = flipped;
    expect(() => decrypt(parts.join(":"))).toThrow();
  });

  it("decrypt throws on a plain (non-v1) string", () => {
    expect(() => decrypt("just some plain text")).toThrow();
  });

  it("decrypt throws on an empty string", () => {
    expect(() => decrypt("")).toThrow();
  });

  it("encrypt throws a clear error when FIELD_ENCRYPTION_KEY is missing", () => {
    const saved = process.env.FIELD_ENCRYPTION_KEY;
    delete process.env.FIELD_ENCRYPTION_KEY;
    try {
      expect(() => encrypt("x")).toThrow(/FIELD_ENCRYPTION_KEY is required/);
    } finally {
      if (saved) process.env.FIELD_ENCRYPTION_KEY = saved;
    }
  });
});

describe("field encryption — edge", () => {
  it("round-trips a string that itself contains the v1: prefix", () => {
    const pathological = "v1:abc:def:ghi";
    const ct = encrypt(pathological);
    expect(decrypt(ct)).toBe(pathological);
  });

  it("round-trips Unicode (Hindi + emoji)", () => {
    const input = "हीमोग्लोबिन 14.2 g/dL ✅🩸";
    expect(decrypt(encrypt(input))).toBe(input);
  });

  it("handles a very large (10KB) input without truncation", () => {
    const big = "क".repeat(10_000);
    expect(decrypt(encrypt(big))).toBe(big);
  });
});
