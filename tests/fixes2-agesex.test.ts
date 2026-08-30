/**
 * tests/fixes2-agesex.test.ts — FIXES2 Phase 4: age BAND + sex from the report.
 *
 * Extract age and sex FROM the report (never collect, never infer). Store the
 * age as a coarse BAND, never the exact figure. Feed the AI only via the frozen
 * pii-strip allowlist, which re-bands a band-midpoint year of birth — so the
 * exact age never reaches the AI and is never stored.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  extractAgeSex,
  ageToBand,
  bandMidpointAge,
  parseAgeYears,
  normalizeSexPrinted,
} from "@/supabase/functions/_shared/report-meta";
import { buildSanitizedContext } from "@/lib/pipeline/pii-strip";

describe("FIXES2 Phase 4 — extraction (positive)", () => {
  it("'Age/Sex: 46 years / Male' → band '40-49' and sex 'Male'", () => {
    const r = extractAgeSex("Patient: Kamlesh Dixit\nAge/Sex : 46 years / Male\nHemoglobin 11.4");
    expect(r.ageBand).toBe("40-49");
    expect(r.sex).toBe("Male");
  });

  it("all the common Indian formats parse", () => {
    expect(extractAgeSex("Age: 46 Y  Sex: M")).toEqual({ ageBand: "40-49", sex: "Male" });
    expect(extractAgeSex("46Y/M")).toEqual({ ageBand: "40-49", sex: "Male" });
    expect(extractAgeSex("Age / Gender: 33 years / Female")).toEqual({ ageBand: "30-39", sex: "Female" });
    expect(extractAgeSex("Age : 72 yrs\nGender : Female")).toEqual({ ageBand: "70-79", sex: "Female" });
    expect(extractAgeSex("28 Years / F")).toEqual({ ageBand: "18-29", sex: "Female" });
  });

  it("the stored age value is a BAND string, never the exact number", () => {
    const r = extractAgeSex("Age/Sex: 46 years / Male");
    expect(typeof r.ageBand).toBe("string");
    expect(r.ageBand).toBe("40-49");
    expect(r.ageBand).not.toBe("46");
    expect(r.ageBand).not.toMatch(/^\d+$/); // never a bare exact age
  });
});

describe("FIXES2 Phase 4 — negative (critical)", () => {
  it("a report without age/sex stores null for both and infers nothing", () => {
    const r = extractAgeSex("Kamlesh Dixit\nHemoglobin 11.4 g/dL\nRBC 3.9");
    expect(r.ageBand).toBeNull();
    expect(r.sex).toBeNull();
  });

  it("never infers age from a name or a parameter value", () => {
    // A number that is a lab value, not an age, must not become an age band.
    const r = extractAgeSex("Name: Test\nHemoglobin: 11 g/dL\nPlatelet: 250");
    expect(r.ageBand).toBeNull();
  });

  it("the exact age never reaches the AI payload — only a band does", () => {
    const { ageBand } = extractAgeSex("Age/Sex: 46 years / Male");
    const refYear = 2026;
    const mid = bandMidpointAge(ageBand)!;
    const ctx = buildSanitizedContext([], {
      reportType: "blood",
      referenceYear: refYear,
      yearOfBirth: refYear - mid, // the pipeline passes a band-midpoint YOB
      sex: "Male",
    });
    // The outbound context carries a BAND enum, never the exact age.
    expect(ctx.ageRange).toMatch(/^(minor|18-25|26-35|36-45|46-55|56-65|65\+|unspecified)$/);
    expect(ctx.ageRange).not.toContain("46");
    expect(ctx.sex).toBe("male");
    // And nothing in the payload is the exact age.
    expect(JSON.stringify(ctx)).not.toMatch(/\b46\b/);
  });

  it("the frozen pii-strip.ts still bands a year of birth internally (allowlist unchanged)", () => {
    const src = readFileSync("lib/pipeline/pii-strip.ts", "utf8");
    // The extraction/banding of the REPORT lives elsewhere; the frozen allowlist
    // still takes a yearOfBirth and produces a band — it was not modified.
    expect(src).toContain("function ageBand(yearOfBirth");
    expect(src).not.toContain("extractAgeSex");
    expect(src).not.toContain("age_band");
  });
});

describe("FIXES2 Phase 4 — edges", () => {
  it("an unparseable/implausible age stores null rather than a wrong band", () => {
    expect(parseAgeYears("460")).toBeNull();
    expect(ageToBand(460)).toBeNull();
    // Implausible age → null band, but a clearly-labelled sex still parses.
    expect(extractAgeSex("Age/Sex: 460 years / Male").ageBand).toBeNull();
    expect(extractAgeSex("Age/Sex: 460 years / Male").sex).toBe("Male");
  });

  it("band boundaries (40, 49) map to the same band", () => {
    expect(ageToBand(40)).toBe("40-49");
    expect(ageToBand(49)).toBe("40-49");
    expect(ageToBand(50)).toBe("50-59");
    expect(ageToBand(17)).toBe("under 18");
    expect(ageToBand(18)).toBe("18-29");
    expect(ageToBand(85)).toBe("80+");
  });

  it("a sex value not in the expected set is stored AS PRINTED, not coerced", () => {
    expect(normalizeSexPrinted("Other")).toBe("Other");
    expect(normalizeSexPrinted("Transgender")).toBe("Transgender");
    expect(normalizeSexPrinted("M")).toBe("Male");
    expect(normalizeSexPrinted("f")).toBe("Female");
    expect(normalizeSexPrinted("")).toBeNull();
    expect(normalizeSexPrinted("123")).toBeNull();
  });

  it("age present without sex (and vice versa) is handled independently", () => {
    expect(extractAgeSex("Age: 55 years").ageBand).toBe("50-59");
    expect(extractAgeSex("Age: 55 years").sex).toBeNull();
    expect(extractAgeSex("Sex: Female").sex).toBe("Female");
    expect(extractAgeSex("Sex: Female").ageBand).toBeNull();
  });
});
