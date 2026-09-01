/**
 * tests/docgate-sweep.test.ts — Phase 5: downstream sweep for the document gate.
 *
 * 5.1 A pregnancy / hormone panel (different units, fewer canonical matches) must
 *     NOT be misclassified as a non-lab-report by the shared gate.
 * 5.3 A rejected upload never reaches the results page or the doctor PDF: it
 *     produces NO report_parameters and NO analysis row — proven directly.
 */
import { describe, it, expect } from "vitest";
import { checkLabReportStructure } from "@/supabase/functions/_shared/document-gate";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  type Row,
} from "./fixtures/camera-harness";

// A real-shape pregnancy / hormone panel — mIU/mL + ng/mL + µIU/mL, cycle-phase
// ranges. Fewer canonical dictionary matches than a CBC, but unmistakably a lab
// report by structure.
const PREGNANCY_REPORT = `SUNRISE FERTILITY LABORATORY
Age/Sex: 29 / Female
Beta hCG        1250    mIU/mL     Follicular 1.9 - 12.5
Progesterone    18.4    ng/mL      Luteal 1.2 - 15.9
Prolactin       22.1    ng/mL      4.8 - 23.3
TSH             1.8     µIU/mL     0.4 - 4.0`;

describe("docgate sweep — 5.1 pregnancy/hormone panel not misclassified", () => {
  it("a pregnancy panel passes the structural gate (high confidence)", () => {
    const r = checkLabReportStructure(PREGNANCY_REPORT);
    expect(r.isLabReport).toBe(true);
    expect(r.confidence).toBe("high");
  });

  it("a single-hormone report with an unusual cycle-phase range still passes", () => {
    const r = checkLabReportStructure("Beta hCG 1250 mIU/mL Follicular 1.9 - 12.5");
    expect(r.isLabReport).toBe(true);
  });
});

describe("docgate sweep — 5.3 a rejection never reaches results / doctor PDF", () => {
  it("a rejected upload produces no report_parameters and no analysis row", async () => {
    const tables = dictionaryTables();
    tables.reports = [{ ...queuedReport({ id: "r", owner_id: "u", status: "queued" }) }];
    const sb = makeSupabase(tables);
    const result = await runEdgePipeline("r", {
      getSupabase: () => sb,
      download: (async () => ({
        buffer: new Uint8Array([1]), path: "u/r/x.pdf", mimeType: "application/pdf", filename: "x.pdf",
      })) as never,
      extractPdf: async () => ({
        rawText: "MRI of the brain shows no acute infarct. Impression: unremarkable study.",
        pageCount: 1,
        perPageText: [""],
      }),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.failure_stage).toBe("document_type");
    // Nothing downstream was written — the results page + doctor PDF have no data
    // to render, and never will for this report.
    expect((tables.report_parameters as Row[]).length).toBe(0);
    expect((tables.analyses as Row[]).length).toBe(0);
  });
});
