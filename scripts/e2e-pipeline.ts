/**
 * scripts/e2e-pipeline.ts — end-to-end pipeline smoke against REAL Supabase +
 * REAL Gemini. Document AI OCR is stubbed (the processor is IAM-blocked, see
 * PROJECT_CONTEXT open items); every other stage — extraction, canonicalization
 * against the seeded dictionary, the real Gemini analysis, encrypt-on-write
 * storage, status transitions — runs for real.
 *
 *   tsx scripts/e2e-pipeline.ts
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { runPipeline } from "../lib/pipeline/run";
import type { OcrResult } from "../lib/types";

loadDevVars();

const SUPA_URL = requireEnv("SUPABASE_URL");
const SERVICE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

const OCR: OcrResult = {
  avgConfidence: 0.94,
  rawText: "Sunrise Diagnostics comprehensive panel",
  pages: [
    {
      pageNumber: 1,
      formFields: [],
      tables: [
        {
          headers: ["Test", "Result", "Unit", "Reference Range"],
          confidence: 0.94,
          rows: [
            ["Hemoglobin", "14.2", "g/dL", "13.0 - 17.0"],
            ["Total Cholesterol", "185", "mg/dL", "0 - 200"],
            ["LDL Cholesterol", "148", "mg/dL", "0 - 130"],
            ["HDL Cholesterol", "52", "mg/dL", "40 - 60"],
            ["Triglycerides", "142", "mg/dL", "0 - 150"],
            ["TSH", "3.2", "uIU/mL", "0.27 - 4.20"],
            ["Vitamin D (25-OH)", "18", "ng/mL", "30 - 100"],
            ["Vitamin B12", "210", "pg/mL", "200 - 900"],
            ["Fasting Glucose", "94", "mg/dL", "70 - 99"],
            ["HbA1c", "5.4", "%", "4.0 - 5.7"],
            ["Creatinine", "0.9", "mg/dL", "0.7 - 1.2"],
          ],
        },
      ],
    },
  ],
};

async function main() {
  const supabase = createClient(SUPA_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });

  const { data: report, error } = await supabase
    .from("reports")
    .insert({ owner_id: null, report_type: "blood", status: "queued" })
    .select("id")
    .single();
  if (error || !report) throw new Error(`create report failed: ${error?.message}`);
  const reportId = report.id as string;
  console.log(`created report ${reportId}`);

  const t0 = Date.now();
  await runPipeline(reportId, {
    getSupabase: () => supabase,
    download: async () => ({ buffer: Buffer.from("stub"), mimeType: "application/pdf", path: `anon/${reportId}/stub.pdf` }),
    runOcr: async () => OCR,
    deleteIntake: async () => true, // no real intake file in this smoke
    region: "GLOBAL",
    referenceYear: 2026,
  });
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

  const { data: finalReport } = await supabase
    .from("reports")
    .select("status, failure_stage, model_used, tokens_in, tokens_out, cost_usd")
    .eq("id", reportId)
    .single();
  const { data: params } = await supabase
    .from("report_parameters")
    .select("raw_name, parameter_id, canonical_value, flag, ref_source, raw_value")
    .eq("report_id", reportId);
  const { data: analysis } = await supabase
    .from("analyses")
    .select("output, model, prompt_version")
    .eq("report_id", reportId)
    .single();

  const matched = (params ?? []).filter((p) => p.parameter_id).length;
  const unmatched = (params ?? []).length - matched;
  const enc = (params ?? [])[0]?.raw_value as string | undefined;

  console.log("\n==== E2E RESULT ====");
  console.log(`status:        ${finalReport?.status}  (failure_stage=${finalReport?.failure_stage ?? "none"})`);
  console.log(`elapsed:       ${elapsed}s`);
  console.log(`params total:  ${(params ?? []).length}  (matched=${matched}, unmatched=${unmatched})`);
  console.log(`model_used:    ${finalReport?.model_used}  tokens in/out=${finalReport?.tokens_in}/${finalReport?.tokens_out}  cost≈₹${finalReport?.cost_usd}`);
  console.log(`raw_value[0] encrypted: ${enc ? enc.startsWith("v1:") : "n/a"}`);
  console.log(`prompt_version: ${analysis?.prompt_version}`);
  const out = analysis?.output as { summary?: string; urgentCare?: boolean; parameters?: Array<{ canonicalName: string; whatYourValueMeans?: string; explanation?: string }> } | undefined;
  console.log(`\nAI summary: ${out?.summary}`);
  console.log(`urgentCare: ${out?.urgentCare}`);
  const first = out?.parameters?.[0];
  if (first) console.log(`\nExample explanation (${first.canonicalName}):\n  ${first.whatYourValueMeans ?? first.explanation}`);
  console.log("\nflags:");
  for (const p of params ?? []) console.log(`  ${p.raw_name}: ${p.flag} (${p.ref_source})`);
  console.log(`\nResults URL: ${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/results/${reportId}`);
}

main().catch((e) => {
  console.error("E2E failed:", (e as Error).message);
  process.exit(1);
});
