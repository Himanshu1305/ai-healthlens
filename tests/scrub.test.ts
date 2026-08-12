import { describe, it, expect } from "vitest";
import { scrubNarrative } from "@/lib/pipeline/scrub";

describe("scrubNarrative — positive (each PII class removed)", () => {
  const cases: Array<[string, string, string]> = [
    ["email", "Contact me at john.doe@example.com please", "john.doe@example.com"],
    ["url", "Report at https://labreports.example.com/r/42 today", "labreports.example.com"],
    ["aadhaar", "UID 1234 5678 9012 on file", "1234 5678 9012"],
    ["pan", "PAN ABCDE1234F verified", "ABCDE1234F"],
    ["phone (india)", "Call 9876543210 for results", "9876543210"],
    ["phone (intl)", "Ring +91 98765 43210 anytime", "98765 43210"],
    ["dob", "DOB 12/05/1990 recorded", "12/05/1990"],
    ["honorific+name", "Reviewed by Dr. Sharma this week", "Sharma"],
    ["address line", "Flat 4B, MG Road, 560001", "560001"],
  ];

  for (const [label, input, token] of cases) {
    it(`removes ${label}`, () => {
      const { clean, removedCount } = scrubNarrative(input);
      expect(removedCount).toBeGreaterThanOrEqual(1);
      expect(clean).not.toContain(token);
    });
  }
});

describe("scrubNarrative — negative", () => {
  it("clean clinical text is unchanged with removedCount 0", () => {
    const input = "The patient reports mild fatigue and gradually improving energy.";
    const { clean, removedCount } = scrubNarrative(input);
    expect(removedCount).toBe(0);
    expect(clean).toBe(input);
  });
});

describe("scrubNarrative — edge", () => {
  it("empty string returns empty with removedCount 0", () => {
    expect(scrubNarrative("")).toEqual({ clean: "", removedCount: 0 });
  });

  it("text that is entirely PII is fully redacted", () => {
    const { clean, removedCount } = scrubNarrative("john@example.com 9876543210");
    expect(removedCount).toBeGreaterThanOrEqual(2);
    expect(clean).not.toContain("john@example.com");
    expect(clean).not.toContain("9876543210");
  });

  it("overlapping/adjacent PII classes are all removed", () => {
    const { clean } = scrubNarrative("Dr. Sharma 9876543210 john@x.co");
    expect(clean).not.toContain("Sharma");
    expect(clean).not.toContain("9876543210");
    expect(clean).not.toContain("john@x.co");
  });

  it("Devanagari names beside an English honorific are removed", () => {
    const { clean } = scrubNarrative("Seen by Dr. राजेश कुमार in clinic");
    expect(clean).not.toContain("राजेश");
    expect(clean).not.toContain("कुमार");
  });

  it("strips configurable header/footer zones (letterhead/footer)", () => {
    const text = [
      "Sunrise Diagnostics Center",
      "123 Health Ave",
      "",
      "Hemoglobin: within normal limits",
      "",
      "Authorized signatory: A. Verma",
    ].join("\n");
    const { clean, removedCount } = scrubNarrative(text, { headerLines: 2, footerLines: 1 });
    expect(clean).not.toContain("Sunrise Diagnostics Center");
    expect(clean).not.toContain("A. Verma");
    expect(clean).toContain("Hemoglobin");
    expect(removedCount).toBeGreaterThanOrEqual(3);
  });
});
