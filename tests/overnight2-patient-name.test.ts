/**
 * tests/overnight2-patient-name.test.ts — OVERNIGHT2 Task 9. A synthetic MedPlus
 * fixture confirms the REGRESSIONS finding-E fix end to end: a bare "Name" label
 * that shares its line with an "Age/Sex" field and sits above a "Lab No" line still
 * yields the patient name, age BAND (never the exact age) and sex. The fix
 * disqualifies only the label's own prefix ("Lab Name"), not any line containing
 * "Lab". Negative + edge cases guard against a wrong or invented name.
 */
import { describe, it, expect } from "vitest";
import {
  extractPatientName,
  extractAgeSex,
} from "@/supabase/functions/_shared/report-meta";

// The exact format the founder's MedPlus report prints (Task 9 spec).
const MEDPLUS_FIXTURE = ["Name: HIMANSHU DIXIT   Age: 46 Years   Sex: Male", "Lab No: 12345"].join("\n");

describe("OVERNIGHT2 Task 9 — positive (the MedPlus fixture)", () => {
  it("extracts the patient name (normalised from ALL-CAPS)", () => {
    expect(extractPatientName(MEDPLUS_FIXTURE)).toBe("Himanshu Dixit");
  });

  it("extracts the age BAND for 46 (never the exact age) and the sex", () => {
    const { ageBand, sex } = extractAgeSex(MEDPLUS_FIXTURE);
    expect(ageBand).toBe("40-49");
    expect(sex).toBe("Male");
  });
});

describe("OVERNIGHT2 Task 9 — negative", () => {
  it("a report with no name field extracts null (not the string 'null'/'undefined')", () => {
    const name = extractPatientName("Hemoglobin 14.2 g/dL 13.0 - 17.0\nGlucose 96 mg/dL 70 - 100");
    expect(name).toBeNull();
    expect(name).not.toBe("null");
    expect(name).not.toBe("undefined");
  });

  it("a lab name whose label prefix is 'Lab' is NOT taken as the patient name", () => {
    expect(extractPatientName("Lab Name : MedPlus Diagnostics Laboratory")).toBeNull();
    // …but an unrelated 'Lab No' field on a real Name line does not suppress it.
    expect(extractPatientName("Name : ANITA RAO   Lab No : 77")).toBe("Anita Rao");
  });
});

describe("OVERNIGHT2 Task 9 — edge", () => {
  it("a two-word name", () => {
    expect(extractPatientName("Name : Ravi Kumar   Age : 51")).toBe("Ravi Kumar");
  });

  it("an all-caps name is title-cased", () => {
    expect(extractPatientName("Patient Name : SUNITA DEVI SHARMA")).toBe("Sunita Devi Sharma");
  });

  it("a name that appears on page 2 (later in the text), not page 1", () => {
    const twoPage = [
      "MedPlus Diagnostics — Cover Page",
      "Package: Full Body Checkup",
      "",
      "----- Page 2 -----",
      "Name : PRIYA IYER            Lab No : 2024/5541",
      "Age/Sex : 38 Y / F",
    ].join("\n");
    expect(extractPatientName(twoPage)).toBe("Priya Iyer");
    const { ageBand, sex } = extractAgeSex(twoPage);
    expect(ageBand).toBe("30-39");
    expect(sex).toBe("Female");
  });
});
