/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * tests/extraction2-pipeline.test.ts — EXTRACTION2 Phase 3. Wiring the structured
 * path into the pipeline with a regex fallback, plus the converter + Layer-0 scrub.
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  extractStructuredRows,
  toCandidateRow,
  scrubForExtraction,
} from "@/lib/pipeline/structured-candidates";
import type { StructuredInvoke } from "@/lib/pipeline/structured-extract";
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";
import { runEdgePipeline } from "../supabase/functions/_shared/pipeline";
import type { CandidateRow, ParameterMatch } from "@/lib/types";

const root = fileURLToPath(new URL("..", import.meta.url));

function erow(p: Partial<ExtractedRow>): ExtractedRow {
  return {
    name: "Haemoglobin", sourceText: "Haemoglobin 13.2 g/dL 13.0 - 17.0", resultType: "numeric",
    value: 13.2, valueText: null, valueOperator: "none", unit: "g/dL", refLow: 13, refHigh: 17,
    refText: "13.0 - 17.0", confidence: "high", ...p,
  };
}
const okInvoke = (rows: ExtractedRow[]): StructuredInvoke => async () => ({ text: JSON.stringify({ parameters: rows }), tokensIn: 1, tokensOut: 1 });

describe("Phase 3 — converter + Layer 0 scrub (unit)", () => {
  it("toCandidateRow: numeric maps value + range", () => {
    const c = toCandidateRow(erow({}), 0);
    expect(c.rawName).toBe("Haemoglobin");
    expect(c.rawValue).toBe("13.2");
    expect(c.printedRangeLow).toBe(13);
    expect(c.printedRangeHigh).toBe(17);
  });
  it("toCandidateRow: detection-limit keeps '<0.005' in rawValue (never coerced)", () => {
    const c = toCandidateRow(erow({ name: "TSH", sourceText: "TSH <0.005 µIU/mL 0.35 - 5.50", value: 0.005, valueText: "<0.005", valueOperator: "lessThan", unit: "µIU/mL", refLow: 0.35, refHigh: 5.5, refText: "0.35 - 5.50" }), 0);
    expect(c.rawValue).toBe("<0.005");
  });
  it("toCandidateRow: qualitative keeps text + flags qualitative", () => {
    const c = toCandidateRow(erow({ name: "HIV I & II", sourceText: "HIV I & II Non-Reactive", resultType: "qualitative", value: null, valueText: "Non-Reactive", unit: null, refLow: null, refHigh: null, refText: null }), 0);
    expect(c.rawValue).toBe("Non-Reactive");
    expect(c.qualityFlags).toContain("qualitative");
  });
  it("scrubForExtraction redacts name/email/honorific but PRESERVES numeric ranges (X1 + BUG 1)", () => {
    const raw = "Dr Anil Sharma\nPatient: RAMESH KUMAR\nemail: ramesh@example.com\nCalcium 8.5 mg/dL 8.8-10.6\nHaemoglobin 13.2 g/dL 13.0 - 17.0";
    const clean = scrubForExtraction(raw, "RAMESH KUMAR");
    // Name + honorific + email are redacted (they cannot collide with a number).
    expect(clean).not.toMatch(/RAMESH/i);
    expect(clean).not.toMatch(/Anil Sharma/i);
    expect(clean).not.toMatch(/ramesh@example\.com/i);
    // The reference ranges survive intact — the narrative scrubber's date pattern
    // no longer corrupts "8.8-10.6" to "[redacted].6".
    expect(clean).toMatch(/8\.8-10\.6/);
    expect(clean).toMatch(/13\.0 - 17\.0/);
    expect(clean).not.toMatch(/redacted].6/);
  });
});

describe("Phase 3 — extractStructuredRows (Layer 1 + 2)", () => {
  it("positive: valid rows survive → CandidateRow[]", async () => {
    const rows = await extractStructuredRows("Haemoglobin 13.2 g/dL 13.0 - 17.0", okInvoke([erow({})]));
    expect(rows).not.toBeNull();
    expect(rows!).toHaveLength(1);
    expect(rows![0].rawName).toBe("Haemoglobin");
  });
  it("edge: half the rows fail evidence validation — the valid half is kept", async () => {
    const good = erow({});
    const bad = erow({ name: "Ferritin", sourceText: "Ferritin 45 ng/mL 30-400", value: 45 }); // not in doc
    const rows = await extractStructuredRows("Haemoglobin 13.2 g/dL 13.0 - 17.0", okInvoke([good, bad]));
    expect(rows).toHaveLength(1);
    expect(rows![0].rawName).toBe("Haemoglobin");
  });
  it("negative: all rows fail validation → null (fallback signal)", async () => {
    const bad = erow({ name: "Ferritin", sourceText: "Ferritin 45 ng/mL 30-400" });
    const rows = await extractStructuredRows("nothing matches here", okInvoke([bad]));
    expect(rows).toBeNull();
  });
  it("negative: Layer 1 exhausts retries → null", async () => {
    const throwing: StructuredInvoke = async () => { throw new Error("503 unavailable"); };
    expect(await extractStructuredRows("doc", throwing)).toBeNull();
  });
});

describe("Phase 3 — flagging is frozen (X2)", () => {
  it("lib/pipeline/flagging.ts is byte-identical to the _shared edge copy", () => {
    const a = readFileSync(join(root, "lib/pipeline/flagging.ts"), "utf8");
    const b = readFileSync(join(root, "supabase/functions/_shared/flagging.ts"), "utf8");
    expect(a).toBe(b);
  });
});

// ---- Pipeline path selection (compact double) --------------------------------
function makeDouble(report: any) {
  const reports = [report];
  const sb: any = {
    from(table: string) {
      const qb: any = {
        _f: [] as any[],
        select() { return this; },
        update(obj: any) { this._u = obj; return this; },
        delete() { this._d = true; return this; },
        insert() { return Promise.resolve({ error: null }); },
        eq(_c: string, _v: unknown) {
          if (this._u && table === "reports") Object.assign(reports[0], this._u);
          return this;
        },
        maybeSingle() {
          if (table === "reports") return Promise.resolve({ data: reports[0] });
          return Promise.resolve({ data: null });
        },
        then(res: any) { return res({ error: null }); }, // await-able terminal
      };
      return qb;
    },
    storage: { from: () => ({ remove: async () => ({ error: null }) }) },
  };
  return { sb, reports };
}

const LAB_TEXT = "MedPlus\nHaemoglobin 13.2 g/dL 13.0 - 17.0\nGlucose 122 mg/dL 70 - 100";
const passCanon = async (rows: CandidateRow[]): Promise<ParameterMatch[]> =>
  rows.map((r) => ({
    ...r, parameterId: "x", canonicalName: r.rawName, category: "cbc", canonicalUnit: r.unit ?? null,
    conversionFactor: 1, canonicalValue: Number.parseFloat(r.rawValue) || 0,
    refLow: r.printedRangeLow ?? null, refHigh: r.printedRangeHigh ?? null, criticalLow: null, criticalHigh: null,
    refSource: "printed_range", flag: "normal", matchMethod: "exact",
  })) as ParameterMatch[];

function baseDeps(reports: any, sb: any) {
  return {
    getSupabase: () => sb,
    download: async () => ({ buffer: new Uint8Array([1]), path: "u/r/x.pdf", mimeType: "application/pdf", filename: "x.pdf" }),
    extractPdf: (async () => ({ rawText: LAB_TEXT, pageCount: 1, perPageText: [LAB_TEXT] })) as any,
    canonicalize: passCanon as any,
    analyze: (async () => ({ output: { parameters: [] }, meta: { model_used: "gemini-flash", tokens_in: 1, tokens_out: 1, cost_usd: 0 }, promptVersion: "v2" })) as any,
    notify: (async () => {}) as any,
  };
}

describe("Phase 3 — pipeline path selection", () => {
  it("positive: structured rows are used (structured path), flagging runs downstream", async () => {
    const { sb, reports } = makeDouble({ id: "r1", owner_id: "u", member_id: null, report_type: "blood", status: "queued" });
    const captured: ParameterMatch[] = [];
    const structured = vi.fn(async () => [toCandidateRow(erow({ name: "STRUCTURED_HB" }), 0)]);
    const res = await runEdgePipeline("r1", {
      ...baseDeps(reports, sb),
      structured: structured as any,
      store: (async (_sb: any, args: any) => { captured.push(...args.matches); }) as any,
    });
    expect(res.ok).toBe(true);
    expect(structured).toHaveBeenCalledOnce();
    expect(captured.map((m) => m.rawName)).toContain("STRUCTURED_HB");
  });

  it("negative: structured returns null → regex fallback produces the rows (X6)", async () => {
    const { sb, reports } = makeDouble({ id: "r2", owner_id: "u", member_id: null, report_type: "blood", status: "queued" });
    const captured: ParameterMatch[] = [];
    const res = await runEdgePipeline("r2", {
      ...baseDeps(reports, sb),
      structured: (async () => null) as any, // Layer 1+2 produced nothing
      store: (async (_sb: any, args: any) => { captured.push(...args.matches); }) as any,
    });
    expect(res.ok).toBe(true);
    // Regex parser extracted from LAB_TEXT — Haemoglobin + Glucose survive.
    const names = captured.map((m) => m.rawName.toLowerCase());
    expect(names.some((n) => /haemoglobin|hemoglobin/.test(n))).toBe(true);
  });
});
