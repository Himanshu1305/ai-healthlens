/**
 * Phase 3 — report list clarity (finding C).
 *
 * The date must NEVER be bare: a printed test date reads "Tested …", an
 * upload-only report reads "Uploaded …". The patient name shows where one was
 * extracted and renders NOTHING where null — never "null", "Unknown", or an
 * invented name (older reports predate extraction and must not be backfilled).
 */
import { describe, it, expect } from "vitest";
import {
  buildReportCard,
  reportDateLine,
  displayPatientName,
  type DashboardReport,
} from "@/lib/dashboard/report-card";

const base: DashboardReport = {
  id: "r",
  created_at: "2026-08-29",
  report_date: "2024-10-24",
  lab_name: "MedPlus",
  panel_summary: null,
  status: "complete",
};

describe("Phase 3 positive: labelled dates", () => {
  it("a report WITH a test date reads 'Tested <date>'", () => {
    const vm = buildReportCard({ ...base, report_date: "2024-10-24" }, []);
    expect(vm.testDate.isUpload).toBe(false);
    expect(reportDateLine(vm.testDate)).toBe("Tested 24 Oct 2024");
  });

  it("a report WITHOUT a test date reads 'Uploaded <date>' (the upload date)", () => {
    const vm = buildReportCard({ ...base, report_date: null }, []);
    expect(vm.testDate.isUpload).toBe(true);
    expect(reportDateLine(vm.testDate)).toBe("Uploaded 29 Aug 2026");
  });

  it("a report WITH a patient name surfaces it on the card", () => {
    const vm = buildReportCard({ ...base, patientName: "Asha Kumar" }, []);
    expect(vm.patientName).toBe("Asha Kumar");
  });
});

describe("Phase 3 negative (critical): never bare, never a placeholder", () => {
  it("EVERY card in a fixture set shows a labelled date (none bare)", () => {
    const fixtures: DashboardReport[] = [
      { ...base, id: "a", report_date: "2024-01-02" },
      { ...base, id: "b", report_date: null },
      { ...base, id: "c", report_date: "2025-12-31", patientName: "Ravi" },
      { ...base, id: "d", report_date: null, created_at: "2026-02-15" },
    ];
    for (const f of fixtures) {
      const line = reportDateLine(buildReportCard(f, []).testDate);
      expect(line).toMatch(/^(Tested|Uploaded) /); // labelled, never bare
    }
  });

  it("a null patient name renders NOTHING — never 'null', 'Unknown' or a placeholder", () => {
    const vm = buildReportCard({ ...base, patientName: null }, []);
    expect(vm.patientName).toBeNull();
    expect(vm.patientName).not.toBe("null");
    expect(vm.patientName).not.toBe("Unknown");
    expect(displayPatientName(undefined)).toBeNull();
    expect(displayPatientName("")).toBeNull();
    expect(displayPatientName("   ")).toBeNull();
  });

  it("no name is invented for an older report (test date present, name absent)", () => {
    // The founder's real row: report_date set, patient_name null → date labelled,
    // name blank. Nothing is fabricated.
    const vm = buildReportCard({ ...base, report_date: "2024-10-10", patientName: null }, []);
    expect(reportDateLine(vm.testDate)).toBe("Tested 10 Oct 2024");
    expect(vm.patientName).toBeNull();
  });
});

describe("Phase 3 edge", () => {
  it("a non-ASCII name renders unchanged", () => {
    expect(displayPatientName("José Ñoño")).toBe("José Ñoño");
    expect(buildReportCard({ ...base, patientName: "  Zoë Müller  " }, []).patientName).toBe(
      "Zoë Müller",
    );
  });

  it("a report where both dates are null is handled honestly (labelled, no crash)", () => {
    const vm = buildReportCard({ ...base, report_date: null, created_at: "" }, []);
    const line = reportDateLine(vm.testDate);
    expect(vm.testDate.isUpload).toBe(true); // treated as an upload, not a test date
    expect(line.startsWith("Uploaded")).toBe(true); // labelled — never a bare/fake date
  });
});
