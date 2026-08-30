/**
 * tests/fixes2-labname.test.ts — FIXES2 Phase 6: lab name extraction rejects
 * package names.
 *
 * Finding 9: `lab_name` was captured as "MDx Joints & Bones Wellness" — a package
 * printed prominently on the report, not the laboratory. Diagnosis: the PDF
 * heuristic already returned null for it (no lab keyword); the wrong value came
 * from the VISION path, where Gemini returned the package heading. The fix rejects
 * package/panel language on BOTH paths and returns null rather than a wrong name
 * (Phase 2 depends on lab identity).
 */
import { describe, it, expect } from "vitest";
import {
  extractLabName,
  sanitizeLabName,
  looksLikePackageName,
} from "@/supabase/functions/_shared/report-meta";

describe("FIXES2 Phase 6 — positive", () => {
  it("a MedPlus report extracts 'MedPlus'", () => {
    expect(extractLabName("MedPlus Diagnostics\nPatient: X\nHemoglobin 11.4")).toBe("MedPlus");
  });

  it("a known lab in the list is extracted", () => {
    expect(extractLabName("Thyrocare Technologies\nTSH 2.1")).toBe("Thyrocare");
    expect(extractLabName("Dr Lal PathLabs Ltd\nGlucose 90")).toBe("Dr Lal PathLabs");
  });

  it("a lab name near an NABL accreditation marker is found", () => {
    const text = "Sunrise Diagnostics\nNABL Accredited (MC-1234)\nPatient: X\nHemoglobin 11.4";
    expect(extractLabName(text)).toBe("Sunrise Diagnostics");
  });
});

describe("FIXES2 Phase 6 — negative (critical)", () => {
  it("'MDx Joints & Bones Wellness' is NOT extracted as a lab name (the reported bug)", () => {
    const text = "MDx Joints & Bones Wellness\nPatient Name: Kamlesh Dixit\nHemoglobin 11.4";
    expect(extractLabName(text)).toBeNull();
    // And the vision-path sanitiser rejects it too (the actual source).
    expect(sanitizeLabName("MDx Joints & Bones Wellness")).toBeNull();
  });

  it("no string containing package/panel language is returned", () => {
    for (const s of [
      "Comprehensive Wellness Package",
      "Diabetes Care Profile",
      "Full Body Checkup",
      "Cardiac Panel",
      "Executive Health Plan",
      "MDx Wellness Diagnostics Package", // even WITH a lab keyword
    ]) {
      expect(looksLikePackageName(s), s).toBe(true);
      expect(sanitizeLabName(s), s).toBeNull();
    }
  });

  it("an unrecognisable report returns null, not a best guess", () => {
    expect(extractLabName("Patient: John Doe\nHemoglobin 11.4 g/dL\nRBC 3.9")).toBeNull();
  });
});

describe("FIXES2 Phase 6 — edges", () => {
  it("a lab not in the known list but with 'Diagnostics' is found", () => {
    expect(extractLabName("GreenCity Diagnostics\nPatient: X\nGlucose 90")).toBe("GreenCity Diagnostics");
    // An ALL-CAPS lab name is normalised to Title Case.
    expect(extractLabName("SUNRISE DIAGNOSTICS\nPatient: X\nGlucose 90")).toBe("Sunrise Diagnostics");
  });

  it("prefers the candidate with accreditation context", () => {
    const text = [
      "City Health Package", // prominent but a package → rejected
      "Metro Reference Laboratory",
      "NABL Certified",
      "Hemoglobin 11.4",
    ].join("\n");
    expect(extractLabName(text)).toBe("Metro Reference Laboratory");
  });

  it("a report with no lab name anywhere returns null (comparison falls back to per-cell)", () => {
    expect(extractLabName("Hemoglobin 11.4\nRBC 3.9\nMCV 88")).toBeNull();
    expect(sanitizeLabName(null)).toBeNull();
    expect(sanitizeLabName("")).toBeNull();
  });

  it("the vision sanitiser keeps a genuine lab name unchanged", () => {
    expect(sanitizeLabName("MedPlus")).toBe("MedPlus");
    expect(sanitizeLabName("Star Diagnostics")).toBe("Star Diagnostics");
  });
});
