/**
 * tests/overnight2-gemini-failure.test.ts — OVERNIGHT2 Task 22. The Gemini failover
 * and total-failure state, tested WITHOUT hitting live Gemini (injected invoke/deps):
 *   - single-key failover: a transport error on the primary retries once on the
 *     fallback (and a non-transport 400 does NOT fail over);
 *   - both keys fail: the error propagates AND logs the greppable failover prefix;
 *   - the edge pipeline turns that thrown analysis error into status='failed'
 *     (failure_stage='analysis') and RESOLVES — it never crashes the function;
 *   - the results page renders a calm failure state for a failed report, not a 500.
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  callWithKeyFailover,
  isTransportFailure,
  FAILOVER_PREFIX,
} from "@/lib/ai/providers/gemini";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  visionOf,
  type Row,
} from "./fixtures/camera-harness";
import type { VisionRow } from "@/supabase/functions/_shared/vision-extract";
import type { analyzeReport } from "@/lib/ai/index";

const root = fileURLToPath(new URL("..", import.meta.url));
const resultsPage = readFileSync(join(root, "app/(app)/results/[id]/page.tsx"), "utf8");

const img = () => ({ buffer: new Uint8Array([1, 2, 3]), path: "anon/r-1/p1.png", mimeType: "image/png", filename: "p1.png" });
const HB: VisionRow = { rawName: "Hemoglobin", rawValue: "15.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false };
const QUOTA = new Error("429 Too Many Requests: resource exhausted");

describe("OVERNIGHT2 Task 22 — single-key failover", () => {
  it("a transport error on the primary retries once on the fallback", async () => {
    const orig = { k: process.env.GEMINI_API_KEY, f: process.env.GEMINI_API_KEY_FALLBACK };
    process.env.GEMINI_API_KEY = "primary-k";
    process.env.GEMINI_API_KEY_FALLBACK = "fallback-k";
    try {
      const seen: string[] = [];
      const { value, keyUsed } = await callWithKeyFailover(async (key, which) => {
        seen.push(which);
        if (which === "primary") throw QUOTA;
        return "ok-from-" + key;
      }, "test");
      expect(seen).toEqual(["primary", "fallback"]);
      expect(keyUsed).toBe("fallback");
      expect(value).toBe("ok-from-fallback-k");
    } finally {
      process.env.GEMINI_API_KEY = orig.k;
      process.env.GEMINI_API_KEY_FALLBACK = orig.f;
    }
  });

  it("a non-transport error (400) does NOT fail over", () => {
    expect(isTransportFailure(new Error("400 Bad Request: invalid argument"))).toBe(false);
    expect(isTransportFailure(QUOTA)).toBe(true);
  });
});

describe("OVERNIGHT2 Task 22 — both keys fail", () => {
  it("propagates the error and logs the greppable failover prefix", async () => {
    const orig = { k: process.env.GEMINI_API_KEY, f: process.env.GEMINI_API_KEY_FALLBACK };
    process.env.GEMINI_API_KEY = "primary-k";
    process.env.GEMINI_API_KEY_FALLBACK = "fallback-k";
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await expect(
        callWithKeyFailover(async () => {
          throw QUOTA;
        }, "analysis:flash"),
      ).rejects.toThrow();
      const logged = err.mock.calls.flat().join(" ");
      expect(logged).toContain(FAILOVER_PREFIX);
      expect(logged).toMatch(/BOTH keys failed/i);
    } finally {
      err.mockRestore();
      process.env.GEMINI_API_KEY = orig.k;
      process.env.GEMINI_API_KEY_FALLBACK = orig.f;
    }
  });
});

describe("OVERNIGHT2 Task 22 — the pipeline degrades to a calm failure, no crash", () => {
  it("a thrown analysis (both keys down) sets status='failed' at 'analysis' and resolves", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);

    // Extract stage → pauses at review (image path).
    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img()]) as never,
      vision: (async () => visionOf([HB])) as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });

    // Analyze stage with a Gemini that is down on BOTH keys — analyzeReport throws.
    const throwingAnalyze = (async () => {
      throw new Error("gemini-pro failed: both keys down (resource exhausted)");
    }) as unknown as typeof analyzeReport;

    const res = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      analyze: throwingAnalyze,
      notify: (async () => {}) as never,
      stage: "analyze",
    });

    expect(res.status).toBe("failed"); // never stuck at 'analyzing'
    expect(res.failure_stage).toBe("analysis");
    expect(tables.reports[0].status).toBe("failed");
    // No results were written from a failed analysis.
    expect((tables.report_parameters as Row[]).length).toBe(0);
  });

  it("31 Dec 2026 — an explanation that never answers fails cleanly before the function is stopped", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img()]) as never,
      vision: (async () => visionOf([HB])) as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    const hangingAnalyze = (() => new Promise(() => {})) as unknown as typeof analyzeReport;
    const res = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      analyze: hangingAnalyze,
      notify: (async () => {}) as never,
      stage: "analyze",
      budgetMs: 8_300, // 300 ms left after the store reserve
    });
    expect(res.status).toBe("failed");
    expect(res.failure_stage).toBe("analysis");
    expect(tables.reports[0].status).toBe("failed");
  });

  it("the run budget stays under the Edge Function's ~150 s stop", async () => {
    const mod = await import("@/supabase/functions/_shared/pipeline");
    expect(mod.EDGE_BUDGET_MS).toBeLessThanOrEqual(145_000);
    await expect(mod.withDeadline(new Promise(() => {}), 20)).rejects.toThrow(/deadline/);
    await expect(mod.withDeadline(Promise.resolve(7), 1000)).resolves.toBe(7);
  });

  it("the results page renders a calm failure state (not a 500) for a failed report", () => {
    expect(resultsPage).toMatch(/rep\.status === "failed"/);
    expect(resultsPage).toMatch(/data-testid=\{isDocType \? "failed-document-type" : "failed-report"\}/);
    // The message is derived from the failure stage, not a raw error dump.
    expect(resultsPage).toMatch(/failureKey\(rep\.failure_stage\)/);
  });
});
