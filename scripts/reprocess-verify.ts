/**
 * scripts/reprocess-verify.ts — PHASE 5.2 end-to-end proof.
 *
 * The original report's PDF was deleted on success, so we cannot re-download it.
 * This drives the REAL pipeline (runEdgePipeline) against the LIVE database with
 * only two injections: the deleted PDF (download/extract) and the Gemini call
 * (analyze). Everything that this fix touched runs for real — canonicalizeRows
 * (against the freshly-seeded dictionary), dedupeMatches, flagFromBounds, and
 * storeResults — so the stored flags prove the fix works end to end.
 *
 *   tsx scripts/reprocess-verify.ts          # creates a throwaway report, verifies, deletes it
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import type { CandidateRow, AnalysisOutput } from "@/lib/types";

loadDevVars();
const sb = createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { autoRefreshToken: false, persistSession: false },
});

// The failing report's 32 printed rows. The three summary/detail duplicates are
// present TWICE — once with a unit, once with missing unit — to exercise dedup.
type R = [name: string, value: string, unit: string, low: number | null, high: number | null];
const PRINTED: R[] = [
  ["Hemoglobin", "15.1", "g/dL", 13, 17],
  ["RBC COUNT", "5.07", "million/µL", 4.5, 5.5],
  ["Total Leucocyte Count", "6660", "/µL", 4000, 10000],
  ["Platelet Count", "1.61", "lakh/µL", 1.5, 4],
  ["Hematocrit", "44.5", "%", 40, 50],
  ["MCV", "87.8", "fL", 83, 101],
  ["MCH", "29.8", "pg", 27, 32],
  ["MCHC", "33.9", "g/dL", 31.5, 34.5],
  ["RDW-CV", "12.9", "%", 7.5, 15.5],
  ["Neutrophils", "51.7", "%", 40, 80],
  ["Lymphocytes", "32.3", "%", 20, 40],
  ["Monocytes", "9", "%", 2, 10],
  ["Eosinophils", "5.9", "%", 1, 6],
  ["Basophils", "1.1", "%", 0, 1],
  ["Mean Platelet Volume", "12.3", "fL", 7, 11],
  ["Absolute Neutrophil Count", "3450", "/µL", 2000, 7000],
  ["Absolute Lymphocyte Count", "2150", "/µL", 1000, 3000],
  ["Absolute Monocyte Count", "600", "/µL", 200, 1000],
  ["Absolute Eosinophil Count", "390", "/µL", 200, 500],
  ["Absolute Basophil Count", "70", "/µL", 20, 100],
  ["Cholesterol - Total", "162", "mg/dL", 0, 200],
  ["Cholesterol - HDL", "31", "mg/dL", 40, 60],
  ["Cholesterol - LDL", "102", "mg/dL", 0, 100],
  ["Cholesterol VLDL", "29", "mg/dL", 5, 40],
  ["Triglycerides", "147", "mg/dL", 0, 150],
  ["Calcium - Serum", "8.5", "mg/dL", 8.8, 10.6],
  ["Creatinine - Serum", "1.01", "mg/dL", null, null], // no printed range → legit unparsed
  ["Hemoglobin A1c", "6.9", "%", 0, 5.7],
  ["Vitamin B12", "311", "pg/mL", 211, 911],
  ["Vitamin D (25-OH)", "35", "ng/mL", 30, 100],
  ["TSH", "2.1", "µIU/mL", 0.4, 4],
  ["Fasting Glucose", "92", "mg/dL", 70, 100],
];
// The three duplicates read again from the detailed panel page (missing unit).
const DUPES: R[] = [
  ["Cholesterol - Total", "162", "", 0, 200],
  ["Hemoglobin", "15.1", "", 13, 17],
  ["Hemoglobin A1c", "6.9", "", 0, 5.7],
];

function toRow([name, value, unit, low, high]: R, i: number): CandidateRow {
  const q: string[] = [];
  if (!unit) q.push("missing_unit");
  if (low === null && high === null) q.push("missing_range");
  return {
    rawName: name,
    rawValue: value,
    unit,
    printedRangeLow: low ?? undefined,
    printedRangeHigh: high ?? undefined,
    confidence: 0.95,
    sourceLocation: `page:1, table:0, row:${i}`,
    qualityFlags: q,
  };
}

const rows: CandidateRow[] = [
  ...PRINTED.map((r, i) => toRow(r, i)),
  ...DUPES.map((r, i) => ({ ...toRow(r, i), sourceLocation: `page:4, table:1, row:${i}`, confidence: 0.9 })),
];

const stubAnalysis = {
  output: {
    summary: "Reprocess verification run.",
    urgentCare: false,
    parameters: [],
    overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
    doctorDiscussionPoints: [],
    language: "en",
  } as AnalysisOutput,
  meta: { model_used: "reprocess-verify", tokens_in: 0, tokens_out: 0, cost_usd: 0 },
  promptVersion: "verify",
};

async function main() {
  const { data: rep, error } = await sb
    .from("reports")
    .insert({ owner_id: null, report_type: "blood", status: "queued" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const reportId = rep.id as string;
  console.log("created throwaway report:", reportId);

  const result = await runEdgePipeline(reportId, {
    getSupabase: () => sb,
    region: "IN",
    download: async () => ({ buffer: new Uint8Array([1]), path: "x", mimeType: "application/pdf", filename: "x.pdf" }),
    extractPdf: async () => ({ rawText: "stub", pages: [] }) as never,
    extract: () => rows,
    analyze: async () => stubAnalysis as never,
    notify: async () => {},
    internalSecret: "x",
  });
  console.log("pipeline result:", JSON.stringify(result));

  const { data } = await sb
    .from("report_parameters")
    .select("raw_name, canonical_value, ref_low, ref_high, flag, parameter_id")
    .eq("report_id", reportId)
    .order("raw_name");
  const stored = data ?? [];

  const flagOf = (name: string) => stored.find((r) => r.raw_name === name)?.flag;
  const countOf = (name: string) => stored.filter((r) => r.raw_name === name).length;

  const checks: Array<[string, unknown, unknown]> = [
    ["Calcium - Serum → borderline_low", flagOf("Calcium - Serum"), "borderline_low"],
    ["Cholesterol - HDL → low", flagOf("Cholesterol - HDL"), "low"],
    ["Cholesterol - LDL → borderline_high", flagOf("Cholesterol - LDL"), "borderline_high"],
    ["Mean Platelet Volume → high", flagOf("Mean Platelet Volume"), "high"],
    ["Basophils → high", flagOf("Basophils"), "high"],
    ["Platelet Count → normal", flagOf("Platelet Count"), "normal"],
    ["Triglycerides → normal", flagOf("Triglycerides"), "normal"],
    ["MCV → normal", flagOf("MCV"), "normal"],
    ["Creatinine - Serum → unparsed", flagOf("Creatinine - Serum"), "unparsed"],
    ["HbA1c appears once", countOf("Hemoglobin A1c"), 1],
    ["Hemoglobin appears once", countOf("Hemoglobin"), 1],
    ["Cholesterol - Total appears once", countOf("Cholesterol - Total"), 1],
    ["unparsed count is 1", stored.filter((r) => r.flag === "unparsed").length, 1],
    ["total rows deduped to 32", stored.length, 32],
    ["matched (parameter_id) count is 32", stored.filter((r) => r.parameter_id).length, 32],
  ];

  console.log("\n── stored rows ───────────────────────────────");
  for (const r of stored)
    console.log((r.flag || "").padEnd(16), (r.raw_name || "").padEnd(28), r.canonical_value, `[${r.ref_low}-${r.ref_high}]`, r.parameter_id ? "matched" : "UNMATCHED");

  console.log("\n── checks ────────────────────────────────────");
  let pass = 0;
  for (const [label, got, want] of checks) {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (ok) pass++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}  (got ${JSON.stringify(got)})`);
  }
  console.log(`\n${pass}/${checks.length} checks passed`);

  // Clean up the throwaway report.
  await sb.from("reports").delete().eq("id", reportId);
  console.log("deleted throwaway report:", reportId);
  if (pass !== checks.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error("reprocess-verify failed:", (e as Error).message);
  process.exitCode = 1;
});
