/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * tests/fixtures/camera-harness.ts — shared in-memory Supabase double + report
 * fixtures for the camera-session pipeline tests. The Storage + Gemini clients
 * are all mocked; no live API is touched.
 */
import type { analyzeReport } from "@/lib/ai/index";
import type { ParameterMatch } from "@/lib/types";
import type { VisionExtraction } from "@/supabase/functions/_shared/vision-extract";
import { runEdgePipeline, type PipelineDeps } from "@/supabase/functions/_shared/pipeline";

/**
 * MULTIPAGE Part B — the image path now PAUSES at 'review' (9.6, shown by default).
 * This drives the report all the way to completion: run the extract stage, and if
 * it pauses at review (an image), resume with the analyze stage (the user's
 * "these look right" confirm with no edits). PDFs complete in one pass and are
 * returned as-is.
 */
export async function runImageToCompletion(
  reportId: string,
  deps: PipelineDeps,
): Promise<Awaited<ReturnType<typeof runEdgePipeline>>> {
  const first = await runEdgePipeline(reportId, deps);
  if (first.status === "review") {
    return runEdgePipeline(reportId, { ...deps, stage: "analyze" });
  }
  return first;
}

export type Row = Record<string, any>;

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

export function makeSupabase(store: Record<string, Row[]>, removeSpy?: (p: string[]) => void) {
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

export function dictionaryTables(): Record<string, Row[]> {
  return {
    parameters: [
      { id: "h1", canonical_name: "hemoglobin", display_name: "Hemoglobin", category: "cbc", canonical_unit: "g/dL" },
      { id: "a1", canonical_name: "hba1c", display_name: "HbA1c", category: "diabetes", canonical_unit: "%" },
      { id: "g1", canonical_name: "fasting glucose", display_name: "Fasting Glucose", category: "diabetes", canonical_unit: "mg/dL" },
    ],
    parameter_synonyms: [],
    reference_ranges: [
      { parameter_id: "h1", source: "who", low: 13, high: 17, verified: true },
      { parameter_id: "a1", source: "who", low: 4, high: 5.7, verified: true },
      { parameter_id: "g1", source: "who", low: 70, high: 100, verified: true },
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

export function queuedReport(overrides: Row = {}): Row {
  return { id: "r-1", owner_id: null, member_id: null, report_type: "blood", status: "queued", failure_stage: null, ...overrides };
}

export const fakeAnalyze = (async (matches: ParameterMatch[]) => ({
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

export function imageDownload(buffer = new Uint8Array([1, 2, 3]), mimeType = "image/jpeg", filename = "report.jpg") {
  return (async () => ({ buffer, path: "anon/r-1/report.jpg", mimeType, filename })) as any;
}

export function visionOf(rows: VisionExtraction["rows"], overrides: Partial<VisionExtraction> = {}): VisionExtraction {
  return {
    rows,
    reportDate: null,
    labName: null,
    patientName: null,
    age: null,
    sex: null,
    usage: { tokensIn: 900, tokensOut: 120, model: "gemini-flash" },
    ...overrides,
  };
}
