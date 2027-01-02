/**
 * tests/docgate-rejection.test.ts — Phase 4: rejection handling, messaging, and
 * the free-tier exclusion.
 *
 * The single most important test here (4.3): a document-gate rejection must NOT
 * count toward the free-tier 2-report limit. The upload gate counts the reports
 * table with `.neq('status','failed')`; a rejected upload is
 * failed('document_type'), so it is excluded — proven end-to-end by running the
 * pipeline to a rejection and mirroring the exact count the route reads.
 */
import { describe, it, expect } from "vitest";
import enMessages from "@/locales/en.json";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import { failureKey, failureTitleKey } from "@/lib/results/processing";
import { evaluateUploadGate } from "@/lib/upload/gate";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  type Row,
} from "./fixtures/camera-harness";

const pdfDownload = (async () => ({
  buffer: new Uint8Array([1, 2, 3]),
  path: "u1/r/report.pdf",
  mimeType: "application/pdf",
  filename: "report.pdf",
})) as never;
const extractedFrom = (rawText: string) => ({ rawText, pageCount: 1, perPageText: [rawText] });
const RADIOLOGY = `MRI OF THE LUMBAR SPINE. Mild disc desiccation at the L4 level
with a small posterior disc bulge indenting the thecal sac. No significant canal
stenosis. Cord signal is normal. Impression: mild degenerative change.`;

/** Mirror EXACTLY what the upload route counts: reports where status <> 'failed'. */
function billableCount(reports: Row[], ownerId: string | null): number {
  return reports.filter((r) => r.owner_id === ownerId && r.status !== "failed").length;
}

describe("docgate rejection — free-tier exclusion (the critical test)", () => {
  it("a document-gate rejection does NOT increment the free-tier report count", async () => {
    const tables = dictionaryTables();
    // A free user already storing ONE valid report, plus a fresh queued upload.
    tables.reports = [
      { ...queuedReport({ id: "r-existing", owner_id: "u1", status: "complete" }) },
      { ...queuedReport({ id: "r-new", owner_id: "u1", status: "queued" }) },
    ];
    const sb = makeSupabase(tables);

    // Before: 2 non-failed rows, but only the valid one is billable once the new
    // upload is judged. Reject the new upload (a radiology PDF).
    const result = await runEdgePipeline("r-new", {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => extractedFrom(RADIOLOGY),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.failure_stage).toBe("document_type");

    // The rejected upload is failed('document_type'), so the count the upload gate
    // reads is 1 — the rejection gave the user nothing and consumed nothing.
    const count = billableCount(tables.reports as Row[], "u1");
    expect(count).toBe(1);
    // The gate sees exactly what it would see without the rejected upload.
    expect(evaluateUploadGate("free", count).allowed).toBe(evaluateUploadGate("free", 1).allowed);
  });

  it("a user rejected twice in a row is still not blocked by the free-tier gate", async () => {
    const tables = dictionaryTables();
    tables.reports = [
      { ...queuedReport({ id: "a", owner_id: "u2", status: "queued" }) },
      { ...queuedReport({ id: "b", owner_id: "u2", status: "queued" }) },
    ];
    const sb = makeSupabase(tables);
    const deps = {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => extractedFrom(RADIOLOGY),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    };
    await runEdgePipeline("a", deps);
    await runEdgePipeline("b", deps);
    const count = billableCount(tables.reports as Row[], "u2");
    expect(count).toBe(0); // both rejected → nothing counted
    expect(evaluateUploadGate("free", count).allowed).toBe(true);
  });

  it("a genuine OCR failure is unaffected — it also does not count (existing precedent intact)", async () => {
    const tables = dictionaryTables();
    tables.reports = [{ ...queuedReport({ id: "ocrfail", owner_id: "u3", status: "queued" }) }];
    const sb = makeSupabase(tables);
    const result = await runEdgePipeline("ocrfail", {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => extractedFrom(""), // no text → ocr failure, NOT document_type
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.failure_stage).toBe("ocr");
    expect(billableCount(tables.reports as Row[], "u3")).toBe(0);
  });
});

describe("docgate rejection — usage_events + messaging", () => {
  it("records a distinct, PII-free report_rejected usage event", async () => {
    const tables = dictionaryTables();
    tables.reports = [{ ...queuedReport({ id: "r", owner_id: "u4", status: "queued" }) }];
    const sb = makeSupabase(tables);
    await runEdgePipeline("r", {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => extractedFrom(RADIOLOGY),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    const events = tables.usage_events as Row[];
    const rej = events.find((e) => e.kind === "report_rejected");
    expect(rej).toBeDefined();
    expect(rej!.report_id).toBe("r");
    // No PII on the event — only the enumerated metering fields.
    expect(Object.keys(rej!).sort()).toEqual(
      ["kind", "period_month", "report_id", "user_id"].sort(),
    );
  });

  it("the rejection message is calm, distinct from OCR-failure, and not a rate-limit message", () => {
    // Distinct KEY from every other failure stage.
    expect(failureKey("document_type")).toBe("failedDocumentType");
    expect(failureKey("document_type")).not.toBe(failureKey("ocr"));
    expect(failureTitleKey("document_type")).toBe("failedDocumentTypeTitle");
    expect(failureTitleKey("ocr")).toBe("failedTitle");

    const proc = enMessages.processing;
    const msg = proc.failedDocumentType;
    const title = proc.failedDocumentTypeTitle;

    // Distinct STRING from the OCR-failure copy.
    expect(msg).not.toBe(proc.failedOcr);
    // It names the real limitation honestly (imaging/prescriptions/other docs).
    expect(msg.toLowerCase()).toMatch(/blood or urine|imaging|prescription/);
    // It is NOT a rate-limit message.
    expect(`${title} ${msg}`.toLowerCase()).not.toMatch(/too many|rate.?limit|try again later|slow down/);
    // It does not blame the user or call the document invalid/wrong.
    expect(`${title} ${msg}`.toLowerCase()).not.toMatch(/invalid|not allowed|your fault|you did|unsupported|error/);
  });
});
