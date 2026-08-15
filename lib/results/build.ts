/**
 * lib/results/build.ts — merge DB rows + AI analysis into the results view model.
 *
 * The separation the whole product rests on:
 *   - flag + range come from report_parameters (DETERMINISTIC, trusted)
 *   - explanatory prose + doctor questions come from analyses.output (AI)
 * The AI never determines a flag or a range here. Pure + testable (no I/O), so
 * the async server component stays thin (see lesson #10).
 */
import type { AnalysisOutput } from "@/lib/types";
import {
  computeSummary,
  orderParameters,
  shouldLeadWithUrgent,
  type ParamLike,
  type Summary,
} from "@/lib/results/summary";

export interface DbReportParameter {
  parameter_id: string | null;
  raw_name: string | null;
  value: number | null;
  canonical_value: number | null;
  unit: string | null;
  ref_low: number | null;
  ref_high: number | null;
  ref_source: string | null;
  flag: string;
  quality_flags?: string[] | null;
  // Embedded dictionary row (supabase select embed); null for unmatched rows.
  parameters?: { display_name?: string | null; canonical_unit?: string | null } | null;
}

export interface DisplayParam extends ParamLike {
  rawName: string;
  refSource: string;
  matched: boolean;
}

export type AnalysisParam = AnalysisOutput["parameters"][number];

export interface ResultsView {
  params: DisplayParam[]; // ordered: attention-worthy first
  summary: Summary;
  urgent: boolean;
  analysisByName: Record<string, AnalysisParam>;
  doctorQuestions: string[];
}

function toDisplay(row: DbReportParameter): DisplayParam {
  const matched = row.parameter_id !== null && row.parameter_id !== undefined;
  const canonical =
    row.parameters?.display_name || row.raw_name || "Unknown parameter";
  const unit = (matched ? row.parameters?.canonical_unit : null) || row.unit || "";
  const value = row.canonical_value ?? row.value ?? 0;
  return {
    canonical,
    value: Number.isFinite(value as number) ? (value as number) : 0,
    unit,
    refLow: row.ref_low ?? 0,
    refHigh: row.ref_high ?? 0,
    flag: row.flag ?? "unparsed",
    rawName: row.raw_name ?? canonical,
    refSource: row.ref_source ?? "none",
    matched,
  };
}

/**
 * Build the results view. `analysis` may be null (e.g. legacy row / parse
 * failure) — the deterministic parameter view still renders.
 */
export function buildResultsView(
  rows: DbReportParameter[],
  analysis: AnalysisOutput | null,
): ResultsView {
  const params = orderParameters((rows ?? []).map(toDisplay));
  const summary = computeSummary(params);
  const urgent = shouldLeadWithUrgent(summary, analysis?.urgentCare ?? false);

  const analysisByName: Record<string, AnalysisParam> = {};
  for (const p of analysis?.parameters ?? []) {
    if (p && typeof p.canonicalName === "string") analysisByName[p.canonicalName] = p;
  }

  return {
    params,
    summary,
    urgent,
    analysisByName,
    doctorQuestions: analysis?.doctorDiscussionPoints ?? [],
  };
}

/** The explanatory text for a parameter card (AI prose; never a flag/range). */
export function explanationFor(a: AnalysisParam | undefined): string {
  if (!a) return "";
  return a.whatYourValueMeans || a.explanation || a.whatItMeasures || "";
}
