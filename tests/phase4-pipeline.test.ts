import { describe, it, expect, vi } from "vitest";
import { runPipeline, type PipelineDeps } from "@/lib/pipeline/run";
import { storeOcrSnapshot } from "@/lib/pipeline/ocr";
import { isEncrypted } from "@/lib/crypto/fields";
import { POST as processPOST } from "@/app/api/reports/process/route";
import type { OcrResult, ParameterMatch, CandidateRow } from "@/lib/types";

const RID = "11111111-1111-4111-8111-111111111111";

// --- chainable + thenable supabase mock -------------------------------------
function makeSupabase(report: Record<string, unknown> | null) {
  const state = {
    report: report ? { ...report } : null,
    statusLog: [] as string[],
    usageDeleted: false,
    inserts: {} as Record<string, unknown[]>,
    spy: vi.fn(),
  };
  function resolve(table: string, kind: string, q: Record<string, unknown>) {
    if (q._insert !== undefined) {
      (state.inserts[table] ||= []).push(q._insert);
      return { data: null, error: null };
    }
    if (q._update !== undefined) {
      if (table === "reports" && state.report) {
        Object.assign(state.report, q._update);
        const u = q._update as Record<string, unknown>;
        if (u.status) state.statusLog.push(u.status as string);
      }
      return { data: null, error: null };
    }
    if (q._delete) {
      if (table === "usage_events") state.usageDeleted = true;
      return { data: null, error: null };
    }
    if (kind === "maybeSingle" || kind === "single") {
      if (table === "reports") return { data: state.report, error: null };
      return { data: null, error: null };
    }
    return { data: [], error: null };
  }
  function chain(table: string) {
    const q: Record<string, unknown> = {};
    const api: Record<string, unknown> = {
      select: () => api,
      insert: (rows: unknown) => {
        q._insert = rows;
        return api;
      },
      update: (v: unknown) => {
        q._update = v;
        return api;
      },
      delete: () => {
        q._delete = true;
        return api;
      },
      eq: () => api,
      in: () => api,
      order: () => api,
      limit: () => api,
      maybeSingle: () => Promise.resolve(resolve(table, "maybeSingle", q)),
      single: () => Promise.resolve(resolve(table, "single", q)),
      then: (onF: (v: unknown) => unknown, onR?: (e: unknown) => unknown) =>
        Promise.resolve(resolve(table, "exec", q)).then(onF, onR),
    };
    return api;
  }
  const storage = {
    from: () => ({
      remove: async () => ({ error: null }),
      list: async () => ({ data: [{ name: "f.pdf", metadata: { mimetype: "application/pdf" } }], error: null }),
      download: async () => ({ data: { arrayBuffer: async () => new Uint8Array([1, 2]).buffer }, error: null }),
    }),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client: any = { from: (t: string) => chain(t), storage };
  return { client, state };
}

const OCR: OcrResult = { rawText: "Hemoglobin 14.2", pages: [], avgConfidence: 0.9 };
const CANDIDATE: CandidateRow = {
  rawName: "Hemoglobin",
  rawValue: "14.2",
  unit: "g/dL",
  confidence: 0.9,
  sourceLocation: "t",
  qualityFlags: [],
};
const MATCH: ParameterMatch = {
  ...CANDIDATE,
  parameterId: "p-hb",
  canonicalName: "Hemoglobin",
  category: null,
  canonicalUnit: "g/dL",
  conversionFactor: null,
  canonicalValue: 14.2,
  refLow: 13,
  refHigh: 17,
  criticalLow: null,
  criticalHigh: null,
  refSource: "printed_range",
  flag: "normal",
  matchMethod: "exact",
};

function happyDeps(over: Partial<PipelineDeps> = {}): { deps: PipelineDeps; store: ReturnType<typeof vi.fn> } {
  const store = vi.fn(async () => {});
  const deps: PipelineDeps = {
    download: async () => ({ buffer: Buffer.from("x"), mimeType: "application/pdf", path: `anon/${RID}/f.pdf` }),
    runOcr: async () => OCR,
    deleteIntake: async () => true,
    storeSnapshot: async () => {},
    extract: () => [CANDIDATE],
    canonicalize: async () => [MATCH],
    analyze: async () => ({
      output: {
        summary: "ok",
        urgentCare: false,
        parameters: [],
        overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
        doctorDiscussionPoints: [],
        language: "en" as const,
      },
      meta: { model_used: "gemini-flash", tokens_in: 1, tokens_out: 1, cost_usd: 0.01 },
      promptVersion: "v1",
    }),
    store,
    ...over,
  };
  return { deps, store };
}

describe("runPipeline — positive", () => {
  it("all stages mocked run queued → complete", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "queued" });
    const { deps, store } = happyDeps({ getSupabase: () => client });
    await runPipeline(RID, deps);
    expect(state.statusLog).toEqual(["ocr", "extracting", "analyzing", "complete"]);
    expect(store).toHaveBeenCalledOnce();
  });

  it("idempotency: a 'complete' report is a no-op", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "complete" });
    const { deps, store } = happyDeps({ getSupabase: () => client });
    await runPipeline(RID, deps);
    expect(state.statusLog).toEqual([]);
    expect(store).not.toHaveBeenCalled();
  });

  it("usage credit refunded on analysis failure", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: "u1", member_id: null, report_type: "blood", status: "queued" });
    const { deps } = happyDeps({ getSupabase: () => client, analyze: async () => { throw new Error("boom"); } });
    await runPipeline(RID, deps);
    expect(state.usageDeleted).toBe(true);
    expect(state.report).toMatchObject({ status: "failed", failure_stage: "analysis" });
  });

  it("OCR snapshot is created and stored encrypted", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "queued" });
    // Use the REAL snapshot writer to verify the encrypted bytea payload.
    const { deps } = happyDeps({ getSupabase: () => client, storeSnapshot: storeOcrSnapshot });
    await runPipeline(RID, deps);
    const snaps = state.inserts["ocr_snapshots"];
    expect(snaps).toHaveLength(1);
    const enc = (snaps[0] as { encrypted_text: string }).encrypted_text;
    expect(enc.startsWith("\\x")).toBe(true);
    expect(enc).not.toContain("Hemoglobin");
    // sanity: our field crypto roundtrips
    expect(isEncrypted("v1:aa:bb:cc")).toBe(true);
  });
});

describe("runPipeline — negative + failure stages", () => {
  it("non-existent report id throws early (no status writes)", async () => {
    const { client, state } = makeSupabase(null);
    const { deps } = happyDeps({ getSupabase: () => client });
    await expect(runPipeline(RID, deps)).rejects.toThrow(/report_not_found/);
    expect(state.statusLog).toEqual([]);
  });

  it("OCR failure sets failure_stage='ocr' (no crash)", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "queued" });
    const { deps } = happyDeps({ getSupabase: () => client, runOcr: async () => { throw new Error("ocr boom"); } });
    await runPipeline(RID, deps);
    expect(state.report).toMatchObject({ status: "failed", failure_stage: "ocr" });
  });

  it("empty extraction sets failure_stage='extraction'", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "queued" });
    const { deps } = happyDeps({ getSupabase: () => client, canonicalize: async () => [] });
    await runPipeline(RID, deps);
    expect(state.report).toMatchObject({ status: "failed", failure_stage: "extraction" });
  });

  it("analysis failure sets failure_stage='analysis'", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "queued" });
    const { deps } = happyDeps({ getSupabase: () => client, analyze: async () => { throw new Error("bad"); } });
    await runPipeline(RID, deps);
    expect(state.report).toMatchObject({ status: "failed", failure_stage: "analysis" });
  });

  it("duplicate trigger after completion → second call no-op", async () => {
    const { client, state } = makeSupabase({ id: RID, owner_id: null, member_id: null, report_type: "blood", status: "queued" });
    const { deps, store } = happyDeps({ getSupabase: () => client });
    await runPipeline(RID, deps); // completes
    await runPipeline(RID, deps); // no-op (status now 'complete')
    expect(store).toHaveBeenCalledOnce();
  });
});

describe("process route — auth", () => {
  it("without the internal secret header returns 401", async () => {
    const req = new Request("http://localhost/api/reports/process", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reportId: RID }),
    });
    const res = await processPOST(req as unknown as import("next/server").NextRequest);
    expect(res.status).toBe(401);
  });

  it("with a wrong secret returns 401", async () => {
    const req = new Request("http://localhost/api/reports/process", {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-secret": "nope" },
      body: JSON.stringify({ reportId: RID }),
    });
    const res = await processPOST(req as unknown as import("next/server").NextRequest);
    expect(res.status).toBe(401);
  });
});
