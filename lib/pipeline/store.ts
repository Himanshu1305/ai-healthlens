/**
 * lib/pipeline/store.ts — persist analysis results (encrypt-on-write).
 *
 * report_parameters.raw_value is field-encrypted (AES-256-GCM); canonical_value
 * is stored as plaintext numeric so trend calculations work. Flags/ranges/names
 * are not PII. Idempotent: an existing result set for the report is replaced.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalysisOutput, ParameterMatch } from "@/lib/types";
import type { GeminiKeyUsed } from "@/lib/ai/providers/gemini";
import { encrypt } from "@/lib/crypto/fields";
import { parseNumeric } from "@/lib/pipeline/extract";

export interface StoreResultsParams {
  reportId: string;
  ownerId: string | null;
  matches: ParameterMatch[];
  analysisOutput: AnalysisOutput;
  modelUsed: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  promptVersion: string;
  /** Which Gemini key served the analysis ('fallback' = failover fired). */
  geminiKeyUsed?: GeminiKeyUsed;
}

export interface StoreDeps {
  /** Override the consent lookup (injected in tests). */
  hasLongitudinalConsent?: (
    supabase: SupabaseClient,
    userId: string,
  ) => Promise<boolean>;
  /** Reference month 'YYYY-MM' for usage metering (injected for determinism). */
  periodMonth?: string;
}

/** Does the user currently grant longitudinal_storage consent? */
export async function hasLongitudinalConsent(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data: versions } = await supabase
    .from("consent_versions")
    .select("id")
    .eq("purpose", "longitudinal_storage");
  const ids = (versions ?? []).map((v: { id: string }) => v.id);
  if (!ids.length) return false;
  const { data } = await supabase
    .from("user_consents")
    .select("granted")
    .eq("user_id", userId)
    .in("consent_version_id", ids)
    .eq("granted", true)
    .limit(1);
  return !!(data && data.length);
}

function periodMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Write the deterministic parameter rows + the AI analysis for a report.
 * Idempotent (replaces any prior result set for the report).
 */
export async function storeResults(
  supabase: SupabaseClient,
  params: StoreResultsParams,
  deps: StoreDeps = {},
): Promise<void> {
  const { reportId, ownerId, matches, analysisOutput } = params;

  // Idempotency: clear any prior result set before inserting.
  await supabase.from("report_parameters").delete().eq("report_id", reportId);
  await supabase.from("analyses").delete().eq("report_id", reportId);

  const rows = matches.map((m) => ({
    report_id: reportId,
    parameter_id: m.parameterId,
    raw_name: m.rawName,
    // Encrypt the raw printed value (health data); keep canonical_value plaintext.
    raw_value: encrypt(m.rawValue ?? ""),
    value: parseNumeric(m.rawValue),
    unit: m.unit || null,
    canonical_value: m.canonicalValue,
    ref_low: m.refLow,
    ref_high: m.refHigh,
    ref_source: m.refSource,
    // RANGES Phase 2 — the full printed band text, so the results page can show
    // every band. Null when the lab printed a simple range or none.
    ref_text: (m as { printedRangeText?: string }).printedRangeText || null,
    flag: m.flag,
    extraction_confidence: Number.isFinite(m.confidence) ? m.confidence : null,
    source_location: m.sourceLocation,
    quality_flags: m.qualityFlags ?? [],
    // EXTRACTION2 display fields (FINAL task-2) — plaintext printed form + operator,
    // so the card renders "<0.005" / "Non-Reactive". Non-PII (a value, not a name).
    value_text: (m as { valueText?: string | null }).valueText ?? null,
    value_operator: (m as { valueOperator?: string }).valueOperator ?? "none",
    // 30 Dec 2026 — the lab's printed note for this test (migration 0038).
    lab_note: m.labNote ?? null,
  }));

  if (rows.length) {
    let { error } = await supabase.from("report_parameters").insert(rows);
    // Before migration 0038 the lab_note column does not exist: store without it
    // rather than fail the whole report.
    if (error && /lab_note/.test(error.message ?? "")) {
      const bare = rows.map(({ lab_note: _drop, ...r }) => r);
      ({ error } = await supabase.from("report_parameters").insert(bare));
    }
    if (error) throw new Error(`store_parameters_failed:${error.message}`);
  }

  const { error: aErr } = await supabase.from("analyses").insert({
    report_id: reportId,
    output: analysisOutput,
    language: analysisOutput.language ?? "en",
    model: params.modelUsed,
    prompt_version: params.promptVersion,
    gemini_key_used: params.geminiKeyUsed ?? "primary",
  });
  if (aErr) throw new Error(`store_analysis_failed:${aErr.message}`);

  await supabase
    .from("reports")
    .update({
      model_used: params.modelUsed,
      tokens_in: params.tokensIn,
      tokens_out: params.tokensOut,
      cost_usd: params.costUsd,
    })
    .eq("id", reportId);

  // Meter usage only for authenticated users who consent to longitudinal storage.
  if (ownerId) {
    const check = deps.hasLongitudinalConsent ?? hasLongitudinalConsent;
    const consented = await check(supabase, ownerId);
    if (consented) {
      await supabase.from("usage_events").insert({
        user_id: ownerId,
        kind: "report_analysis",
        report_id: reportId,
        period_month: deps.periodMonth ?? periodMonth(),
      });
    }
  }

  // Append-only audit trail.
  await supabase.from("audit_log").insert({
    user_id: ownerId,
    action: "report_analyzed",
    table_name: "reports",
    target_id: reportId,
    metadata: { model: params.modelUsed, prompt_version: params.promptVersion },
  });
}
