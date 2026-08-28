/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * tests/day9-edge-pipeline.test.ts — Phase 3: the Supabase Edge Function
 * pipeline (supabase/functions/_shared/pipeline.ts), unit-tested in Node with
 * the Storage + Gemini clients mocked via an in-memory Supabase double.
 *
 * The single most important test here is the T9 regression: the outbound Gemini
 * payload must contain NO PII (patient name / phone / doctor / lab name).
 */
import { describe, it, expect, vi } from "vitest";
import {
  runEdgePipeline,
  handleRequest,
  derivePanelSummary,
  keepQualityMatch,
} from "../supabase/functions/_shared/pipeline";
import { analyzeReport, type CallModel } from "@/lib/ai/index";
import { validateAnalysisV2 } from "@/lib/ai/validate";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";
import { directionFor } from "@/content/parameters/directions";
import { isEncrypted } from "@/lib/crypto/fields";
import type { OcrResult, ParameterMatch } from "@/lib/types";

// -----------------------------------------------------------------------------
// In-memory Supabase double (only the surface the pipeline touches).
// -----------------------------------------------------------------------------
type Row = Record<string, any>;

class QB {
  private filters: Array<[string, unknown]> = [];
  private op: "select" | "insert" | "update" | "delete" = "select";
  private payload: any = null;
  private mode: "" | "maybe" | "one" = "";
  constructor(private store: Record<string, Row[]>, private table: string) {}
  select() {
    return this;
  }
  insert(rows: Row | Row[]) {
    this.op = "insert";
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }
  update(obj: Row) {
    this.op = "update";
    this.payload = obj;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(c: string, v: unknown) {
    this.filters.push([c, v]);
    return this;
  }
  neq(c: string, v: unknown) {
    this.filters.push(["!" + c, v]);
    return this;
  }
  in(c: string, v: unknown[]) {
    this.filters.push(["in:" + c, v]);
    return this;
  }
  order() {
    return this;
  }
  limit() {
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this.run();
  }
  single() {
    this.mode = "one";
    return this.run();
  }
  then(res: (v: any) => void, rej?: (e: any) => void) {
    return this.run().then(res, rej);
  }
  private matches(row: Row): boolean {
    for (const [c, v] of this.filters) {
      if (c.startsWith("!")) {
        if (row[c.slice(1)] === v) return false;
      } else if (c.startsWith("in:")) {
        if (!(v as unknown[]).includes(row[c.slice(3)])) return false;
      } else if (row[c] !== v) return false;
    }
    return true;
  }
  private async run(): Promise<{ data: any; error: any }> {
    const t = (this.store[this.table] ??= []);
    if (this.op === "insert") {
      for (const r of this.payload) t.push({ ...r });
      return { data: this.payload, error: null };
    }
    if (this.op === "update") {
      for (const r of t) if (this.matches(r)) Object.assign(r, this.payload);
      return { data: null, error: null };
    }
    if (this.op === "delete") {
      this.store[this.table] = t.filter((r) => !this.matches(r));
      return { data: null, error: null };
    }
    const rows = t.filter((r) => this.matches(r));
    if (this.mode === "maybe" || this.mode === "one") {
      return { data: rows[0] ?? null, error: null };
    }
    return { data: rows, error: null };
  }
}

interface StorageFile {
  name: string;
  metadata?: { mimetype?: string };
}

function makeSupabase(opts: {
  tables?: Record<string, Row[]>;
  storageFiles?: StorageFile[];
  blobBytes?: Uint8Array;
  removeSpy?: (paths: string[]) => void;
}) {
  const store: Record<string, Row[]> = opts.tables ?? {};
  const files = opts.storageFiles ?? [{ name: "report.pdf" }];
  const blob = opts.blobBytes ?? new Uint8Array([1, 2, 3]);
  return {
    _store: store,
    from(table: string) {
      return new QB(store, table);
    },
    storage: {
      from() {
        return {
          async list() {
            return { data: files, error: null };
          },
          async download() {
            return {
              data: { arrayBuffer: async () => blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength) },
              error: null,
            };
          },
          async remove(paths: string[]) {
            opts.removeSpy?.(paths);
            return { data: null, error: null };
          },
        };
      },
    },
  } as any;
}

// -----------------------------------------------------------------------------
// Dictionary + report fixtures.
// -----------------------------------------------------------------------------
function dictionaryTables(): Record<string, Row[]> {
  return {
    parameters: [
      { id: "h1", canonical_name: "hemoglobin", display_name: "Hemoglobin", category: "cbc", canonical_unit: "g/dL" },
      { id: "a1", canonical_name: "hba1c", display_name: "HbA1c", category: "diabetes", canonical_unit: "%" },
      { id: "l1", canonical_name: "ldl cholesterol", display_name: "LDL Cholesterol", category: "lipid", canonical_unit: "mg/dL" },
    ],
    parameter_synonyms: [],
    reference_ranges: [
      { parameter_id: "h1", source: "who", low: 13, high: 17, critical_low: null, critical_high: null, verified: true },
      { parameter_id: "a1", source: "who", low: 4, high: 5.7, critical_low: null, critical_high: null, verified: true },
      { parameter_id: "l1", source: "who", low: 0, high: 130, critical_low: null, critical_high: null, verified: true },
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

// Raw report text carrying PII we must never leak to the AI.
const PII = {
  patient: "Ramesh Kumar",
  phone: "9876543210",
  doctor: "Dr Sharma",
  lab: "MedPlus",
};
const RAW_WITH_PII = `MEDPLUS DIAGNOSTICS LABORATORY
Patient Name: ${PII.patient}    Phone: ${PII.phone}
Referring Doctor: ${PII.doctor}
Sample Drawn: 10-Oct-2024
Hemoglobin 15.1 g/dL 13.0 - 17.0
HbA1c 6.9 % 4.0 - 5.7
LDL Cholesterol 148 mg/dL 0 - 130`;

function queuedReport(overrides: Row = {}): Row {
  return {
    id: "r-1",
    owner_id: null,
    member_id: null,
    report_type: "blood",
    status: "queued",
    failure_stage: null,
    ...overrides,
  };
}

/** A fake analyze that returns a canned, valid AnalysisResult (no Gemini). */
const fakeAnalyze = (async (matches: ParameterMatch[]) => ({
  output: {
    summary: "Your results are mostly calm.",
    urgentCare: false,
    parameters: matches
      .filter((m) => m.canonicalName)
      .map((m) => ({
        canonicalName: m.canonicalName!,
        explanation: "A calm explanation.",
        flagContext: m.flag,
        inPlainWords: "This measures something in your blood.",
        lifestyle: { diet: [], exercise: [], other: [], sleep: [] },
      })),
    overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
    doctorDiscussionPoints: [],
    language: "en" as const,
  },
  meta: { model_used: "gemini-flash", tokens_in: 10, tokens_out: 20, cost_usd: 0.001 },
  promptVersion: "v2",
})) as unknown as typeof analyzeReport;

function extractedFrom(rawText: string) {
  return { rawText, pageCount: 1, perPageText: [rawText] };
}

// -----------------------------------------------------------------------------
// Positive
// -----------------------------------------------------------------------------
describe("day9 edge pipeline — positive", () => {
  it("runs queued→ocr→extracting→analyzing→complete and writes metadata + rows", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const removeSpy = vi.fn();
    const sb = makeSupabase({ tables, removeSpy });

    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom(RAW_WITH_PII),
      analyze: fakeAnalyze,
      notify: (async () => {}) as any,
    });

    expect(result.ok).toBe(true);
    const rep = tables.reports[0];
    expect(rep.status).toBe("complete");
    expect(rep.report_date).toBe("2024-10-10");
    expect(rep.lab_name).toBe("MedPlus");
    // panel_summary derived from matched categories (dictionary order).
    expect(rep.panel_summary).toEqual(["cbc", "diabetes", "lipid"]);

    // report_parameters: canonical_value plaintext, raw_value encrypted.
    const params = tables.report_parameters;
    expect(params.length).toBeGreaterThanOrEqual(3);
    const hb = params.find((p) => p.parameter_id === "h1");
    expect(hb).toBeDefined();
    expect(hb!.canonical_value).toBe(15.1);
    expect(typeof hb!.raw_value).toBe("string");
    expect(isEncrypted(hb!.raw_value)).toBe(true);

    // analyses row created.
    expect(tables.analyses.length).toBe(1);
    expect(tables.analyses[0].model).toBe("gemini-flash");
    expect(tables.analyses[0].prompt_version).toBe("v2");

    // Original PDF deleted.
    expect(removeSpy).toHaveBeenCalled();
  });

  it("keepQualityMatch keeps dictionary matches + real labs, drops noise", () => {
    // Dictionary match → always kept.
    expect(keepQualityMatch({ matchMethod: "exact", canonicalValue: 5, refLow: null, refHigh: null, unit: "" } as any)).toBe(true);
    // Unmatched but real lab (value + printed range + unit) → kept.
    expect(keepQualityMatch({ matchMethod: "unmatched", canonicalValue: 87.8, refLow: 83, refHigh: 101, unit: "fL" } as any)).toBe(true);
    // Header/footer/legend noise → dropped.
    expect(keepQualityMatch({ matchMethod: "unmatched", canonicalValue: 46, refLow: null, refHigh: null, unit: "years" } as any)).toBe(false);
    expect(keepQualityMatch({ matchMethod: "unmatched", canonicalValue: 200, refLow: null, refHigh: null, unit: "" } as any)).toBe(false);
  });

  it("derivePanelSummary returns distinct categories in order, skipping unmatched", () => {
    const fake = [
      { category: "cbc" },
      { category: "cbc" },
      { category: null },
      { category: "lipid" },
    ] as unknown as ParameterMatch[];
    expect(derivePanelSummary(fake)).toEqual(["cbc", "lipid"]);
  });
});

// -----------------------------------------------------------------------------
// Negative — the T9 no-PII regression is the most important test in this session
// -----------------------------------------------------------------------------
describe("day9 edge pipeline — negative", () => {
  it("the outbound Gemini payload contains NO PII (T9 regression)", async () => {
    // Build the real matches the pipeline would produce from the PII-laden text,
    // then run the REAL analyzeReport with a capturing model to inspect exactly
    // what would be sent to Gemini.
    const tables = dictionaryTables();
    const sb = makeSupabase({ tables });
    const ocr: OcrResult = { rawText: RAW_WITH_PII, pages: [], avgConfidence: 1 };
    const rows = extractCandidateRows(ocr);
    const matches = await canonicalizeRows(rows, sb, "IN");

    let capturedSystem = "";
    let capturedUser = "";
    const capture: CallModel = async (system, user) => {
      capturedSystem = system;
      capturedUser = user;
      // Return a valid v2 response for the matched (allowlisted) names.
      const names = matches.map((m) => m.canonicalName).filter(Boolean) as string[];
      return {
        text: JSON.stringify({
          summary: "Calm summary of your results here.",
          reportSummary: "A calm reading of your report, in plain words.",
          urgentCare: false,
          parameters: names.map((n) => ({
            canonicalName: n,
            inPlainWords: "This measures something in your blood.",
            whatItMeasures: "It reflects your blood.",
            whatYourValueMeans: "Your value sits within a fair band.",
            direction: directionFor(n),
            lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          })),
          overallLifestyle: { diet: [], exercise: [], sleep: [] },
          questionGroups: [
            { group: "about_this_result", questions: ["What do these results mean for me?"] },
          ],
        }),
        tokensIn: 5,
        tokensOut: 5,
      };
    };

    await analyzeReport(
      matches,
      { reportType: "blood", sex: "male", yearOfBirth: 1985, referenceYear: 2026 },
      1,
      "IN",
      { callModel: capture },
    );

    const outbound = capturedSystem + "\n" + capturedUser;
    expect(outbound).not.toContain(PII.patient);
    expect(outbound).not.toContain(PII.phone);
    expect(outbound).not.toContain(PII.doctor);
    expect(outbound).not.toContain(PII.lab);
    expect(outbound).not.toContain("Ramesh");
    expect(outbound).not.toContain("Sharma");
    // Sanity: the sanitised numeric values DID make it in.
    expect(outbound).toContain("15.1");
  });

  it("a request without the internal secret returns 401", async () => {
    const req = new Request("http://x/process-report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reportId: "r-1" }),
    });
    const res = await handleRequest(req, { internalSecret: "S3CRET" });
    expect(res.status).toBe(401);
  });

  it("a report whose status is not queued returns {skipped} and does not reprocess", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport({ status: "complete" })];
    const sb = makeSupabase({ tables });
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom(RAW_WITH_PII),
      analyze: fakeAnalyze,
    });
    expect(result.skipped).toBe(true);
    expect(result.status).toBe("complete");
    // No parameters were written (no reprocessing).
    expect(tables.report_parameters.length).toBe(0);
  });

  it("Gemini output with an invented parameter fails validation", () => {
    const r = validateAnalysisV2(
      JSON.stringify({
        summary: "x",
        urgentCare: false,
        parameters: [{ canonicalName: "MadeUpMarker", inPlainWords: "x", whatItMeasures: "x", whatYourValueMeans: "x", direction: "balance", lifestyle: { diet: [], exercise: [], sleep: [], other: [] } }],
        overallLifestyle: { diet: [], exercise: [], sleep: [] },
        questionGroups: [{ group: "about_this_result", questions: ["q?"] }],
      }),
      { expectedNames: ["Hemoglobin"], expectUrgent: false, flagByName: { Hemoglobin: "normal" }, directionByName: { Hemoglobin: "balance" }, providedQuestions: ["q?"] },
    );
    expect(r.ok).toBe(false);
  });

  it("Gemini output with a drug name fails validation", () => {
    const r = validateAnalysisV2(
      JSON.stringify({
        summary: "x",
        urgentCare: false,
        parameters: [{ canonicalName: "Hemoglobin", inPlainWords: "This measures oxygen in your blood.", whatItMeasures: "x", whatYourValueMeans: "Your value is fair.", direction: "balance", lifestyle: { diet: [], exercise: [], sleep: [], other: [] } }],
        overallLifestyle: { diet: [], exercise: [], sleep: [] },
        questionGroups: [{ group: "what_to_do_next", questions: ["Should I take metformin 500 mg daily?"] }],
      }),
      { expectedNames: ["Hemoglobin"], expectUrgent: false, flagByName: { Hemoglobin: "normal" }, directionByName: { Hemoglobin: "balance" }, providedQuestions: ["q?"] },
    );
    expect(r.ok).toBe(false);
  });

  it("Gemini output claiming urgentCare when no critical flag exists is rejected (T8)", () => {
    const r = validateAnalysisV2(
      JSON.stringify({
        summary: "x",
        urgentCare: true, // wrong — no critical flag
        parameters: [{ canonicalName: "Hemoglobin", inPlainWords: "This measures oxygen in your blood.", whatItMeasures: "x", whatYourValueMeans: "Your value is fair.", direction: "balance", lifestyle: { diet: [], exercise: [], sleep: [], other: [] } }],
        overallLifestyle: { diet: [], exercise: [], sleep: [] },
        questionGroups: [{ group: "about_this_result", questions: ["q?"] }],
      }),
      { expectedNames: ["Hemoglobin"], expectUrgent: false, flagByName: { Hemoglobin: "normal" }, directionByName: { Hemoglobin: "balance" }, providedQuestions: ["q?"] },
    );
    expect(r.ok).toBe(false);
  });
});

// -----------------------------------------------------------------------------
// Edge
// -----------------------------------------------------------------------------
describe("day9 edge pipeline — edge", () => {
  it("a PDF with zero extractable text fails at the ocr stage (no crash)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase({ tables });
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => ({ rawText: "", pageCount: 0, perPageText: [] }),
      analyze: fakeAnalyze,
    });
    expect(result.status).toBe("failed");
    expect(result.failure_stage).toBe("ocr");
    expect(tables.reports[0].status).toBe("failed");
    expect(tables.reports[0].failure_stage).toBe("ocr");
  });

  it("a report with a single parameter completes", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase({ tables });
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom("MedPlus Laboratory\nHemoglobin 15.1 g/dL 13.0 - 17.0"),
      analyze: fakeAnalyze,
    });
    expect(result.ok).toBe(true);
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].panel_summary).toEqual(["cbc"]);
  });

  it("a report with 40 parameters completes", async () => {
    const tables: Record<string, Row[]> = {
      parameters: [],
      parameter_synonyms: [],
      reference_ranges: [],
      unit_conversions: [],
      report_parameters: [],
      analyses: [],
      audit_log: [],
      reports: [queuedReport()],
    };
    const lines: string[] = [];
    for (let i = 1; i <= 40; i++) {
      tables.parameters.push({ id: `p${i}`, canonical_name: `param${i}`, display_name: `Param${i}`, category: `panel${i % 5}`, canonical_unit: "u" });
      tables.reference_ranges.push({ parameter_id: `p${i}`, source: "who", low: 0, high: 100, verified: true });
      lines.push(`Param${i} 5 u 0 - 100`);
    }
    const sb = makeSupabase({ tables });
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom(lines.join("\n")),
      analyze: fakeAnalyze,
    });
    expect(result.ok).toBe(true);
    expect(tables.report_parameters.length).toBe(40);
  });

  it("a report with no printed date completes with report_date = null", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase({ tables });
    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom("MedPlus Laboratory\nHemoglobin 15.1 g/dL 13.0 - 17.0"),
      analyze: fakeAnalyze,
    });
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].report_date).toBeNull();
    expect(tables.reports[0].lab_name).toBe("MedPlus");
  });

  it("a report from an unknown lab completes with lab_name = null", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase({ tables });
    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom("Sample Drawn: 10-Oct-2024\nHemoglobin 15.1 g/dL 13.0 - 17.0"),
      analyze: fakeAnalyze,
    });
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].report_date).toBe("2024-10-10");
    expect(tables.reports[0].lab_name).toBeNull();
  });

  it("an email send failure does not change the report status from complete", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase({ tables });
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom(RAW_WITH_PII),
      analyze: fakeAnalyze,
      notify: (async () => {
        throw new Error("email provider down");
      }) as any,
    });
    expect(result.ok).toBe(true);
    expect(tables.reports[0].status).toBe("complete");
  });

  it("a duplicate webhook delivery for the same report is a no-op", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase({ tables });
    const deps = {
      getSupabase: () => sb,
      extractPdf: async () => extractedFrom(RAW_WITH_PII),
      analyze: fakeAnalyze,
      notify: (async () => {}) as any,
    };
    const first = await runEdgePipeline("r-1", deps);
    const second = await runEdgePipeline("r-1", deps);
    expect(first.ok).toBe(true);
    expect(second.skipped).toBe(true);
    expect(second.status).toBe("complete");
    // Exactly one analysis row — the second call did not reprocess.
    expect(tables.analyses.length).toBe(1);
  });
});
