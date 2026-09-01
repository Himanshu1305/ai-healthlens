/**
 * tests/regressions-patient-name.test.ts — REGRESSIONS finding E: patient_name
 * was NULL for every MedPlus report in production (report_date + lab_name
 * extracted fine), i.e. EXTRACTION failed, not rendering.
 *
 * Root cause: Pass 2 of extractPatientName skipped the WHOLE line if it contained
 * any doctor/lab keyword. MedPlus prints "Name : HIMANSHU DIXIT   Lab No : 12345"
 * on one line, so the "Lab No" field made the guard discard the patient's name.
 * The fix disqualifies only when the keyword is the label's own prefix
 * ("Doctor Name", "Lab Name"), not an unrelated field after the value.
 *
 * The decisive regression is the MedPlus format itself — the previous tests only
 * fed "Patient Name:" fixtures where the name survived, so they passed while the
 * real format returned null.
 */
import { describe, it, expect } from "vitest";
import { extractPatientName } from "@/supabase/functions/_shared/report-meta";

describe("finding E — positive: the MedPlus 'Name : X  Lab No : N' format extracts", () => {
  it("THE REGRESSION: a bare Name label sharing a line with a Lab No field extracts the name", () => {
    expect(extractPatientName("Name : HIMANSHU DIXIT   Lab No : 12345")).toBe("Himanshu Dixit");
  });

  it("extracts from a realistic MedPlus header block", () => {
    const medplus = [
      "MedPlus Diagnostics",
      "Name : HIMANSHU DIXIT            Lab No : 2024/0912",
      "Age/Sex : 34 Y / M              Referred By : Dr. A. Rao",
      "Collected : 01-Aug-2026         Reported : 02-Aug-2026",
      "",
      "Hemoglobin 14.2 g/dL 13.0 - 17.0",
    ].join("\n");
    expect(extractPatientName(medplus)).toBe("Himanshu Dixit");
  });

  it("still extracts an explicit Patient Name label (Pass 1 unchanged)", () => {
    expect(extractPatientName("Patient Name : Kamlesh Dixit   Age/Sex : 45 Y / M")).toBe("Kamlesh Dixit");
    expect(extractPatientName("Patient Name : MR. AARAV SHARMA   Age : 30")).toBe("Aarav Sharma");
  });
});

describe("finding E — negative (critical): never a doctor/lab name, never invented", () => {
  it("a Doctor Name / Referring / Lab Name label is NOT taken as the patient", () => {
    expect(extractPatientName("Doctor Name : Dr Sharma\nSample Drawn: 10-Oct-2024")).toBeNull();
    expect(extractPatientName("Referring Doctor: Dr Sharma")).toBeNull();
    expect(extractPatientName("Lab Name : MedPlus Diagnostics")).toBeNull();
    expect(extractPatientName("Referred By Name : Dr A Rao")).toBeNull();
  });

  it("a report with NO name field returns null — no name is invented (T5 / R2)", () => {
    expect(extractPatientName("SUNRISE DIAGNOSTICS LABORATORY\nHemoglobin 13.5")).toBeNull();
    expect(extractPatientName("Hemoglobin 13.5 g/dL 13.0 - 17.0")).toBeNull();
    expect(extractPatientName("")).toBeNull();
  });

  it("never returns a lab name even when it follows a Name-ish token", () => {
    expect(extractPatientName("Name : MedPlus Laboratory")).toBeNull();
  });
});

describe("finding E — edge", () => {
  it("a non-ASCII (Devanagari) name extracts", () => {
    expect(extractPatientName("Name : रमेश कुमार   Lab No : 7")).toBe("रमेश कुमार");
  });

  it("an honorific + ALL-CAPS name is cleaned and title-cased", () => {
    expect(extractPatientName("Name : MR. HIMANSHU DIXIT")).toBe("Himanshu Dixit");
  });

  it("the value is trimmed at the next field, not run into it", () => {
    expect(extractPatientName("Name: ASHA K   Age: 30   Sex: F")).toBe("Asha K");
  });

  it("a lab keyword AFTER the name (unrelated field) no longer suppresses extraction", () => {
    // This is exactly the production failure — assert it stays fixed.
    expect(extractPatientName("Name : PRIYA NAIR   Lab No : 9  Sample : Blood")).toBe("Priya Nair");
  });
});
