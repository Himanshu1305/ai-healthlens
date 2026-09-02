/**
 * tests/uploadfix-render.test.ts — UPLOADFIX Phase 1.
 *
 * The reproduced cause (see UPLOADFIX_REPORT.md): the browser Supabase client
 * (lib/supabase/client.ts) is built from NEXT_PUBLIC_* values that were NOT
 * inlined into the production client bundle, so createBrowserClient threw on the
 * processing screen — the only client-side caller — and crashed every post-upload
 * results view. Two fixes: (1) inline the PUBLIC values at build (next.config),
 * and (2) make the processing screen's realtime NON-load-bearing so it can never
 * crash the page regardless.
 *
 * These unit tests lock both fixes + prove the server render is safe. The
 * DECISIVE gate is e2e/results-no-pageerror.spec.ts (a pageerror listener) — unit
 * tests passed three times while the founder kept seeing the error, because they
 * run in node with the env present.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { buildReportSummary, type SynthParam } from "@/lib/results/synthesis";
import { triageParams } from "@/lib/results/triage";
import { PANEL_BY_KEY } from "@/content/parameters/types";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { decidePoll } from "@/lib/results/processing";
import type { AnalysisOutput } from "@/lib/types";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

// A representative completed report: low / borderline-low / normal, matching the
// founder's shape (RBC low, Hemoglobin borderline-low, Platelet + MCV normal).
function rows(): DbReportParameter[] {
  const mk = (raw: string, value: number, flag: string, low: number, high: number): DbReportParameter => ({
    parameter_id: "x", raw_name: raw, value, canonical_value: value, unit: "x",
    ref_low: low, ref_high: high, ref_source: "printed_range", flag, quality_flags: null,
    parameters: { display_name: raw, canonical_unit: "x" },
  });
  return [
    mk("RBC", 3.9, "low", 4.5, 5.9),
    mk("Hemoglobin", 13.1, "borderline_low", 13.0, 17.0),
    mk("Platelet Count", 250, "normal", 150, 410),
    mk("MCV", 88, "normal", 80, 100),
  ];
}
const analysis = {
  summary: "…", language: "en", urgentCare: false,
  reportSummary: { standOut: [], readTogether: [], steady: [] },
  parameters: [{ canonicalName: "RBC", whatYourValueMeans: "…" }],
  doctorDiscussionPoints: [],
} as unknown as AnalysisOutput;

describe("UPLOADFIX Phase 1 — the ROOT fix: NEXT_PUBLIC_* inlined at build", () => {
  const cfg = read("next.config.ts");
  it("next.config inlines NEXT_PUBLIC_SUPABASE_URL + ANON_KEY into the client bundle", () => {
    expect(cfg).toMatch(/env:\s*\{/);
    expect(cfg).toMatch(/NEXT_PUBLIC_SUPABASE_URL:\s*\n?\s*process\.env\.NEXT_PUBLIC_SUPABASE_URL\s*\?\?/);
    expect(cfg).toMatch(/NEXT_PUBLIC_SUPABASE_ANON_KEY:\s*\n?\s*process\.env\.NEXT_PUBLIC_SUPABASE_ANON_KEY\s*\?\?/);
    // The fallback is a real supabase URL + an anon JWT (public), never undefined.
    expect(cfg).toMatch(/https:\/\/[a-z]+\.supabase\.co/);
    expect(cfg).toMatch(/"eyJ[A-Za-z0-9._-]+"/);
  });
});

describe("UPLOADFIX Phase 1 — the DEFENSIVE fix: realtime is never load-bearing", () => {
  const src = read("app/(app)/results/[id]/processing.tsx");
  it("createClient() is inside a try/catch, not at the effect top level", () => {
    // The old bug: `const supabase = createClient();` ran unconditionally and its
    // throw crashed the screen. It must now be guarded.
    expect(src).toMatch(/try\s*\{[\s\S]*?const supabase = createClient\(\)/);
    expect(src).toMatch(/catch\s*\([\s\S]*?\)\s*\{[\s\S]*?\[processing\] realtime unavailable/);
  });
  it("a realtime failure falls back to the polling backstop (fetch), not a crash", () => {
    expect(src).toMatch(/removeRealtime\?\.\(\)/); // cleanup tolerates no-channel
    expect(src).toMatch(/fetch\(`\/api\/reports\/\$\{reportId\}`/); // the backstop
    // The cleanup uses the guarded ref, never a top-level `supabase`/`channel`.
    expect(src).not.toMatch(/return \(\) => \{[\s\S]*?supabase\.removeChannel/);
  });
});

describe("UPLOADFIX Phase 1 — the server render is safe on the real shape", () => {
  it("buildResultsView + buildReportSummary + triageParams never throw", () => {
    const view = buildResultsView(rows(), analysis);
    const synth = view.params.map((p) => ({
      canonical: p.canonical, value: p.value, unit: p.unit, flag: p.flag,
      refLow: p.hasRange ? p.refLow : null, refHigh: p.hasRange ? p.refHigh : null,
      bodyRole: getParameterPageByCanonical(p.canonical)?.inPlainWords,
    })) as SynthParam[];
    expect(() => buildReportSummary(synth)).not.toThrow();
    expect(() =>
      triageParams(
        view.params,
        (c) => { const pg = getParameterPageByCanonical(c); return pg ? { key: pg.panel, label: PANEL_BY_KEY[pg.panel].name } : { key: "other", label: "Other" }; },
        (c) => getParameterPageByCanonical(c)?.isTumourMarker === true,
      ),
    ).not.toThrow();
  });

  it("a null analysis (legacy / v2) still builds without throwing", () => {
    expect(() => buildResultsView(rows(), null)).not.toThrow();
  });

  it("an empty report builds without throwing", () => {
    expect(() => buildResultsView([], analysis)).not.toThrow();
  });
});

describe("UPLOADFIX Phase 1 — R1: real errors preserved", () => {
  it("a failed report still resolves to the failure view", () => {
    expect(decidePoll("failed", 1000)).toBe("failed");
  });
  it("a complete report navigates; a queued one keeps polling", () => {
    expect(decidePoll("complete", 1000)).toBe("complete");
    expect(decidePoll("queued", 1000)).toBe("polling");
  });
});
