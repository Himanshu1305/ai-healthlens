/**
 * tests/audit-doctor-pdf-robustness.test.ts — PRELAUNCH AUDIT bug #1. The doctor PDF
 * module must NOT depend on regenerator-runtime at load time: a top-level
 * `import "regenerator-runtime/runtime.js"` made the WHOLE module (English PDFs
 * included) fail to load when the package was missing from node_modules, breaking 6
 * test files + all doctor-PDF generation. The regenerator shim is now loaded lazily,
 * only on the Devanagari path, with graceful English fallback.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import { buildDoctorSummaryData } from "@/lib/pdf/doctor-summary";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = readFileSync(join(root, "lib/pdf/doctor-summary-pdf.ts"), "utf8");

function sampleData() {
  return buildDoctorSummaryData({
    params: [{ canonical: "Hemoglobin", value: 10.2, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "low" }],
    priorParams: [], questionGroups: [], reportDate: "2026-09-10", uploadDate: "2026-09-10",
    labName: "Apollo", personName: null, patientName: null, patientAge: "40-49", patientSex: "F", generatedOn: "2026-09-14",
  });
}

describe("AUDIT bug #1 — doctor PDF module is robust to a missing regenerator-runtime", () => {
  it("has NO top-level regenerator-runtime import (fragility removed)", () => {
    expect(src).not.toMatch(/^import\s+["']regenerator-runtime/m);
    // the shim is loaded lazily + guarded
    expect(src).toContain("ensureDevanagariShaper");
    expect(src).toMatch(/await import\("regenerator-runtime\/runtime\.js"\)/);
    expect(src).toContain("catch");
  });

  it("the English PDF renders (the common path never touches the shim)", async () => {
    const bytes = await renderDoctorSummaryPdf(sampleData());
    expect(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46).toBe(true);
  });
});
