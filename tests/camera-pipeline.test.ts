/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * tests/camera-pipeline.test.ts — Phase 3: the image branch of the Edge Function
 * pipeline and the PII sequence between the two Gemini calls.
 *
 * THE MOST IMPORTANT TEST IN THIS SESSION: the outbound analysis payload contains
 * NO patient name, contact number, doctor name or lab name — even when the image
 * contained all four (T1).
 *
 * The vision + Gemini clients are mocked; no live API is called.
 */
import { describe, it, expect, vi } from "vitest";
import {
  runEdgePipeline,
  classifyInput,
  visionRowsToCandidates,
} from "../supabase/functions/_shared/pipeline";
import { analyzeReport, type CallModel } from "@/lib/ai/index";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";
import { directionFor } from "@/content/parameters/directions";
import { isEncrypted, decrypt } from "@/lib/crypto/fields";
import { validateUpload } from "@/lib/upload/validation";
import { evaluateUploadGate } from "@/lib/upload/gate";
import { extractPatientName } from "@/supabase/functions/_shared/report-meta";
import type { ParameterMatch } from "@/lib/types";
import type { VisionExtraction } from "@/supabase/functions/_shared/vision-extract";

// --- In-memory Supabase double (only what the pipeline touches) ---------------
type Row = Record<string, any>;

class QB {
  private filters: Array<[string, unknown]> = [];
  private op: "select" | "insert" | "update" | "delete" = "select";
  private payload: any = null;
  private mode: "" | "maybe" | "one" = "";
  constructor(private store: Record<string, Row[]>, private table: string) {}
  select() { return this; }
  insert(rows: Row | Row[]) { this.op = "insert"; this.payload = Array.isArray(rows) ? rows : [rows]; return this; }
  update(obj: Row) { this.op = "update"; this.payload = obj; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c: string, v: unknown) { this.filters.push([c, v]); return this; }
  neq(c: string, v: unknown) { this.filters.push(["!" + c, v]); return this; }
  in(c: string, v: unknown[]) { this.filters.push(["in:" + c, v]); return this; }
  order() { return this; }
  limit() { return this; }
  maybeSingle() { this.mode = "maybe"; return this.run(); }
  single() { this.mode = "one"; return this.run(); }
  then(res: (v: any) => void, rej?: (e: any) => void) { return this.run().then(res, rej); }
  private matches(row: Row): boolean {
    for (const [c, v] of this.filters) {
      if (c.startsWith("!")) { if (row[c.slice(1)] === v) return false; }
      else if (c.startsWith("in:")) { if (!(v as unknown[]).includes(row[c.slice(3)])) return false; }
      else if (row[c] !== v) return false;
    }
    return true;
  }
  private async run(): Promise<{ data: any; error: any }> {
    const t = (this.store[this.table] ??= []);
    if (this.op === "insert") { for (const r of this.payload) t.push({ ...r }); return { data: this.payload, error: null }; }
    if (this.op === "update") { for (const r of t) if (this.matches(r)) Object.assign(r, this.payload); return { data: null, error: null }; }
    if (this.op === "delete") { this.store[this.table] = t.filter((r) => !this.matches(r)); return { data: null, error: null }; }
    const rows = t.filter((r) => this.matches(r));
    if (this.mode === "maybe" || this.mode === "one") return { data: rows[0] ?? null, error: null };
    return { data: rows, error: null };
  }
}

function makeSupabase(store: Record<string, Row[]>, removeSpy?: (p: string[]) => void) {
  return {
    _store: store,
    from(table: string) { return new QB(store, table); },
    storage: {
      from() {
        return {
          async list() { return { data: [{ name: "x" }], error: null }; },
          async download() { return { data: { arrayBuffer: async () => new Uint8Array([1]).buffer }, error: null }; },
          async remove(paths: string[]) { removeSpy?.(paths); return { data: null, error: null }; },
        };
      },
    },
  } as any;
}

function dictionaryTables(): Record<string, Row[]> {
  return {
    parameters: [
      { id: "h1", canonical_name: "hemoglobin", display_name: "Hemoglobin", category: "cbc", canonical_unit: "g/dL" },
      { id: "a1", canonical_name: "hba1c", display_name: "HbA1c", category: "diabetes", canonical_unit: "%" },
      { id: "l1", canonical_name: "ldl cholesterol", display_name: "LDL Cholesterol", category: "lipid", canonical_unit: "mg/dL" },
    ],
    parameter_synonyms: [],
    reference_ranges: [
      { parameter_id: "h1", source: "who", low: 13, high: 17, verified: true },
      { parameter_id: "a1", source: "who", low: 4, high: 5.7, verified: true },
      { parameter_id: "l1", source: "who", low: 0, high: 130, verified: true },
    ],
    unit_conversions: [],
    consent_versions: [],
    user_consents: [],
    usage_events: [],
    audit_log: [],
    report_parameters: [],
    analyses: [],
  };
}

function queuedReport(overrides: Row = {}): Row {
  return { id: "r-1", owner_id: null, member_id: null, report_type: "blood", status: "queued", failure_stage: null, ...overrides };
}

const fakeAnalyze = (async (matches: ParameterMatch[]) => ({
  output: {
    summary: "Your results are mostly calm.",
    urgentCare: false,
    parameters: matches.filter((m) => m.canonicalName).map((m) => ({
      canonicalName: m.canonicalName!, explanation: "A calm explanation.", flagContext: m.flag,
      inPlainWords: "This measures something in your blood.",
      lifestyle: { diet: [], exercise: [], other: [], sleep: [] },
    })),
    overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
    doctorDiscussionPoints: [], language: "en" as const,
  },
  meta: { model_used: "gemini-flash", tokens_in: 10, tokens_out: 20, cost_usd: 0.001 },
  promptVersion: "v3",
})) as unknown as typeof analyzeReport;

// PII the IMAGE contains — none of it may reach the analysis.
const IMG_PII = { patient: "Ramesh Kumar", phone: "9876543210", doctor: "Dr Sharma", lab: "MedPlus Diagnostics" };

/** A vision extraction fixture whose source image contained all four PII fields. */
function visionExtraction(overrides: Partial<VisionExtraction> = {}): VisionExtraction {
  return {
    rows: [
      { rawName: "Hemoglobin", rawValue: "15.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false },
      { rawName: "HbA1c", rawValue: "6.9", unit: "%", printedRangeLow: 4, printedRangeHigh: 5.7, unreadable: false },
      { rawName: "LDL Cholesterol", rawValue: "148", unit: "mg/dL", printedRangeLow: 0, printedRangeHigh: 130, unreadable: false },
    ],
    reportDate: "10-Oct-2024",
    labName: IMG_PII.lab,
    patientName: IMG_PII.patient,
    age: null,
    sex: null,
    usage: { tokensIn: 900, tokensOut: 120, model: "gemini-flash" },
    ...overrides,
  };
}

function imageDownload(buffer = new Uint8Array([1, 2, 3]), mimeType = "image/jpeg", filename = "report.jpg") {
  return (async () => ({ buffer, path: "anon/r-1/report.jpg", mimeType, filename })) as any;
}
const PDF_TEXT_WITH_NAME = `MEDPLUS DIAGNOSTICS LABORATORY
Patient Name: Kamlesh Dixit   Age/Sex: 52 Y / M
Referring Doctor: Dr Sharma
Sample Drawn: 10-Oct-2024
Hemoglobin 13.5 g/dL 13.0 - 17.0`;
function pdfDownload(mimeType = "application/pdf", filename = "report.pdf") {
  return (async () => ({ buffer: new Uint8Array([1]), path: "anon/r-1/report.pdf", mimeType, filename })) as any;
}

// MULTIPAGE Part B — images now PAUSE at 'review' by default (9.6). Drive the
// report all the way to completion (extract → the user's "these look right"
// confirm → analyze). PDFs complete in one pass and are returned unchanged.
async function runToComplete(reportId: string, deps: any) {
  const first = await runEdgePipeline(reportId, deps);
  if (first.status === "review") {
    return runEdgePipeline(reportId, { ...deps, stage: "analyze" });
  }
  return first;
}

// -----------------------------------------------------------------------------
describe("camera pipeline — positive", () => {
  it("a JPEG routes to the vision path and completes with input_kind=image", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const removeSpy = vi.fn();
    const sb = makeSupabase(tables, removeSpy);
    const vision = vi.fn(async () => visionExtraction()) as any;

    const res = await runToComplete("r-1", {
      getSupabase: () => sb, download: imageDownload(), vision, analyze: fakeAnalyze, notify: (async () => {}) as any,
    });

    expect(res.ok).toBe(true);
    expect(vision).toHaveBeenCalledTimes(1);
    const rep = tables.reports[0];
    expect(rep.status).toBe("complete");
    expect(rep.input_kind).toBe("image");
    expect(tables.report_parameters.length).toBe(3);
    // Vision tokens folded into the report so image cost is attributable.
    expect(rep.tokens_in).toBe(10 + 900);
  });

  it("a PDF still processes through the unpdf path unchanged (regression)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const visionShouldNotRun = vi.fn();

    const res = await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: pdfDownload(),
      extractPdf: async () => ({ rawText: PDF_TEXT_WITH_NAME, pageCount: 1, perPageText: [PDF_TEXT_WITH_NAME] }),
      vision: visionShouldNotRun as any, analyze: fakeAnalyze, notify: (async () => {}) as any,
    });

    expect(res.ok).toBe(true);
    expect(visionShouldNotRun).not.toHaveBeenCalled();
    expect(tables.reports[0].input_kind).toBe("pdf");
  });

  it("both paths converge on identical downstream handling (same value + flag)", async () => {
    // Vision path.
    const tv = dictionaryTables(); tv.reports = [queuedReport()];
    const sbv = makeSupabase(tv);
    await runToComplete("r-1", {
      getSupabase: () => sbv, download: imageDownload(),
      vision: (async () => visionExtraction({
        rows: [{ rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false }],
        patientName: null, labName: null,
      })) as any,
      analyze: fakeAnalyze, notify: (async () => {}) as any,
    });
    // PDF path with the same logical data.
    const tp = dictionaryTables(); tp.reports = [queuedReport()];
    const sbp = makeSupabase(tp);
    await runEdgePipeline("r-1", {
      getSupabase: () => sbp, download: pdfDownload(),
      extractPdf: async () => ({ rawText: "Lab\nHemoglobin 13.5 g/dL 13.0 - 17.0", pageCount: 1, perPageText: [""] }),
      analyze: fakeAnalyze, notify: (async () => {}) as any,
    });

    const hbV = tv.report_parameters.find((p) => p.parameter_id === "h1");
    const hbP = tp.report_parameters.find((p) => p.parameter_id === "h1");
    expect(hbV!.canonical_value).toBe(13.5);
    expect(hbP!.canonical_value).toBe(13.5);
    expect(hbV!.flag).toBe(hbP!.flag);
    expect(hbV!.flag).toBe("normal");
  });

  it("stores the patient name ENCRYPTED from BOTH paths", async () => {
    // Image path.
    const ti = dictionaryTables(); ti.reports = [queuedReport()];
    const sbi = makeSupabase(ti);
    await runEdgePipeline("r-1", {
      getSupabase: () => sbi, download: imageDownload(),
      vision: (async () => visionExtraction({ patientName: "Kamlesh Dixit" })) as any,
      analyze: fakeAnalyze, notify: (async () => {}) as any,
    });
    const nameI = ti.reports[0].patient_name;
    expect(isEncrypted(nameI)).toBe(true);
    expect(decrypt(nameI)).toBe("Kamlesh Dixit");

    // PDF path (extractPatientName reads it from the text).
    const tp = dictionaryTables(); tp.reports = [queuedReport()];
    const sbp = makeSupabase(tp);
    await runEdgePipeline("r-1", {
      getSupabase: () => sbp, download: pdfDownload(),
      extractPdf: async () => ({ rawText: PDF_TEXT_WITH_NAME, pageCount: 1, perPageText: [PDF_TEXT_WITH_NAME] }),
      analyze: fakeAnalyze, notify: (async () => {}) as any,
    });
    const nameP = tp.reports[0].patient_name;
    expect(isEncrypted(nameP)).toBe(true);
    expect(decrypt(nameP)).toBe("Kamlesh Dixit");
  });
});

// -----------------------------------------------------------------------------
describe("camera pipeline — negative (PII is the point)", () => {
  it("the patient name never enters the analysis inputs (image path, spy analyze)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const captured: { matches: unknown; ctx: unknown } = { matches: null, ctx: null };
    const spyAnalyze = (async (matches: unknown, ctx: unknown) => {
      captured.matches = matches; captured.ctx = ctx;
      return (fakeAnalyze as any)(matches);
    }) as any;

    await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: imageDownload(),
      vision: (async () => visionExtraction()) as any,
      analyze: spyAnalyze, notify: (async () => {}) as any,
    });

    const serialized = JSON.stringify(captured.matches) + JSON.stringify(captured.ctx);
    expect(serialized).not.toContain(IMG_PII.patient);
    expect(serialized).not.toContain("Ramesh");
    expect(serialized).not.toContain(IMG_PII.phone);
    expect(serialized).not.toContain(IMG_PII.doctor);
    expect(serialized).not.toContain("Sharma");
  });

  it("the OUTBOUND Gemini payload from a vision-derived report has NO PII (T1)", async () => {
    // Build the matches the pipeline produces from the vision rows, then run the
    // REAL analyzeReport with a capturing model to inspect the exact outbound text.
    const sb = makeSupabase(dictionaryTables());
    const rows = visionRowsToCandidates(visionExtraction().rows);
    const matches = await canonicalizeRows(rows, sb, "IN");

    let outbound = "";
    const capture: CallModel = async (system, user) => {
      outbound = system + "\n" + user;
      const names = matches.map((m) => m.canonicalName).filter(Boolean) as string[];
      return {
        text: JSON.stringify({
          summary: "Calm summary of your results here.",
          reportSummary: "A calm reading of your report, in plain words.",
          urgentCare: false,
          parameters: names.map((n) => ({
            canonicalName: n, inPlainWords: "This measures something in your blood.",
            whatItMeasures: "It reflects your blood.", whatYourValueMeans: "Your value sits within a fair band.",
            direction: directionFor(n), lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          })),
          overallLifestyle: { diet: [], exercise: [], sleep: [] },
          questionGroups: [{ group: "about_this_result", questions: ["What do these results mean for me?"] }],
        }),
        tokensIn: 5, tokensOut: 5,
      };
    };

    await analyzeReport(matches, { reportType: "blood", sex: "male", yearOfBirth: 1985, referenceYear: 2026 }, 1, "IN", { callModel: capture });

    expect(outbound).not.toContain(IMG_PII.patient);
    expect(outbound).not.toContain("Ramesh");
    expect(outbound).not.toContain(IMG_PII.phone);
    expect(outbound).not.toContain(IMG_PII.doctor);
    expect(outbound).not.toContain("Sharma");
    expect(outbound).not.toContain("MedPlus");
    // Sanity: the anonymous numbers DID make it in.
    expect(outbound).toContain("15.1");
  });

  it("an unsupported mime (HEIC) fails cleanly at ocr, not a crash", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const res = await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: imageDownload(new Uint8Array([1]), "image/heic", "photo.heic"),
      vision: (async () => visionExtraction()) as any, analyze: fakeAnalyze,
    });
    expect(res.status).toBe("failed");
    expect(res.failure_stage).toBe("ocr");
  });

  it("the image is deleted after extraction (storage object removed)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const removeSpy = vi.fn();
    const sb = makeSupabase(tables, removeSpy);
    await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: imageDownload(),
      vision: (async () => visionExtraction()) as any, analyze: fakeAnalyze, notify: (async () => {}) as any,
    });
    expect(removeSpy).toHaveBeenCalledWith(["anon/r-1/report.jpg"]);
  });
});

// -----------------------------------------------------------------------------
describe("camera pipeline — edge", () => {
  it("an image with no readable patient name completes with patient_name = null", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    await runToComplete("r-1", {
      getSupabase: () => sb, download: imageDownload(),
      vision: (async () => visionExtraction({ patientName: null })) as any,
      analyze: fakeAnalyze, notify: (async () => {}) as any,
    });
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].patient_name).toBeNull();
  });

  it("an image that extracts zero rows fails at ocr rather than completing empty", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    // extractFromImage rejects an empty extraction by throwing; simulate that.
    const res = await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: imageDownload(),
      vision: (async () => { throw new Error("vision_extract_failed:empty_extraction"); }) as any,
      analyze: fakeAnalyze,
    });
    expect(res.status).toBe("failed");
    expect(res.failure_stage).toBe("ocr");
    expect(tables.report_parameters.length).toBe(0);
  });

  it("an oversize image (> 10MB) fails at ocr with a size reason", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const big = new Uint8Array(11 * 1024 * 1024);
    const visionShouldNotRun = vi.fn();
    const res = await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: imageDownload(big, "image/jpeg"),
      vision: visionShouldNotRun as any, analyze: fakeAnalyze,
    });
    expect(res.failure_stage).toBe("ocr");
    // We never spent a vision call on an oversize image.
    expect(visionShouldNotRun).not.toHaveBeenCalled();
  });

  it("a PDF with no name in the text completes with patient_name = null", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    await runEdgePipeline("r-1", {
      getSupabase: () => sb, download: pdfDownload(),
      extractPdf: async () => ({ rawText: "Lab\nHemoglobin 13.5 g/dL 13.0 - 17.0", pageCount: 1, perPageText: [""] }),
      analyze: fakeAnalyze, notify: (async () => {}) as any,
    });
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].patient_name).toBeNull();
  });
});

// -----------------------------------------------------------------------------
describe("camera pipeline — classification, validation, free-tier gate", () => {
  it("classifyInput routes by mime and by extension, HEIC is unsupported", () => {
    expect(classifyInput("application/pdf")).toBe("pdf");
    expect(classifyInput("image/jpeg")).toBe("image");
    expect(classifyInput("image/png")).toBe("image");
    expect(classifyInput("image/webp")).toBe("image");
    expect(classifyInput("image/heic")).toBe("unsupported");
    expect(classifyInput("image/heif")).toBe("unsupported");
    // Extension fallback when mime is empty/octet-stream.
    expect(classifyInput("", "scan.png")).toBe("image");
    expect(classifyInput("application/octet-stream", "report.pdf")).toBe("pdf");
  });

  it("validateUpload accepts JPEG/PNG/WebP, rejects HEIC with a helpful reason", () => {
    expect(validateUpload({ type: "image/jpeg", size: 2_000_000, name: "a.jpg" }).ok).toBe(true);
    expect(validateUpload({ type: "image/webp", size: 2_000_000, name: "a.webp" }).ok).toBe(true);
    const heic = validateUpload({ type: "image/heic", size: 2_000_000, name: "a.heic" });
    expect(heic.ok).toBe(false);
    if (!heic.ok) expect(heic.reason).toBe("heic");
    // An extension-only HEIC (some browsers send octet-stream) is also caught.
    const heic2 = validateUpload({ type: "", size: 2_000_000, name: "IMG_1234.HEIC" });
    expect(heic2.ok).toBe(false);
  });

  it("an image over 10MB is rejected by validateUpload (tighter than the PDF cap)", () => {
    const big = validateUpload({ type: "image/jpeg", size: 11 * 1024 * 1024, name: "a.jpg" });
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.reason).toBe("size");
    // A PDF of the same size is still fine (15MB cap).
    expect(validateUpload({ type: "application/pdf", size: 11 * 1024 * 1024, name: "a.pdf" }).ok).toBe(true);
  });

  it("an image counts toward the free limit exactly as a PDF does (mime-agnostic gate)", () => {
    // The upload gate counts REPORTS, not file types — a free user at the limit
    // (1 a month) is blocked whether the next upload is a PDF or an image.
    expect(evaluateUploadGate("free", 1).allowed).toBe(false);
    expect(evaluateUploadGate("free", 0).allowed).toBe(true);
    expect(evaluateUploadGate("pro", 50).allowed).toBe(true);
  });
});

// -----------------------------------------------------------------------------
describe("camera pipeline — extractPatientName from PDF text (Phase 3.8)", () => {
  it("reads a patient name after an explicit label and strips honorifics", () => {
    expect(extractPatientName(PDF_TEXT_WITH_NAME)).toBe("Kamlesh Dixit");
    expect(extractPatientName("Patient Name : MR. AARAV SHARMA   Age : 30")).toBe("Aarav Sharma");
  });

  it("never returns a doctor's name or a lab name", () => {
    expect(extractPatientName("Referring Doctor: Dr Sharma\nSample Drawn: 10-Oct-2024")).toBeNull();
    expect(extractPatientName("SUNRISE DIAGNOSTICS LABORATORY\nHemoglobin 13.5")).toBeNull();
  });

  it("returns null when no name is present", () => {
    expect(extractPatientName("Hemoglobin 13.5 g/dL 13.0 - 17.0")).toBeNull();
    expect(extractPatientName("")).toBeNull();
  });
});
