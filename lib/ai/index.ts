/**
 * lib/ai/index.ts — analysis orchestrator.
 *
 * Day 2: returns a deterministic MOCK AnalysisOutput (no real model call). The
 * router + providers exist and are unit-tested; wiring the real call is Day 3.
 * The caller records model_used='mock', tokens_in/out=0, cost_usd=0 on the
 * reports row.
 */
import type { CandidateRow, AnalysisOutput } from "@/lib/types";
import type { SanitizeInput } from "@/lib/pipeline/pii-strip";
import {
  MOCK_REPORT_PARAMETERS,
  MOCK_SUMMARY,
  MOCK_DOCTOR_QUESTIONS,
} from "@/fixtures/mock-report";

export interface AnalysisMeta {
  model_used: string;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number;
}

export const MOCK_META: AnalysisMeta = {
  model_used: "mock",
  tokens_in: 0,
  tokens_out: 0,
  cost_usd: 0,
};

export async function analyzeReport(
  _rows: CandidateRow[],
  _ctx: SanitizeInput,
  _avgConfidence: number,
): Promise<AnalysisOutput> {
  // TODO: replace with real call in Day 3 (route via lib/ai/router → providers).
  void _rows;
  void _ctx;
  void _avgConfidence;
  return {
    summary: `${MOCK_SUMMARY.normal} of ${MOCK_SUMMARY.total} results within range`,
    urgentCare: MOCK_SUMMARY.critical > 0,
    parameters: MOCK_REPORT_PARAMETERS.map((p) => ({
      canonicalName: p.canonical,
      explanation: "Plain-language explanation coming from the model in Day 3.",
      flagContext: p.flag,
      lifestyle: { diet: [], exercise: [], other: [] },
    })),
    overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
    doctorDiscussionPoints: [...MOCK_DOCTOR_QUESTIONS],
    language: "en",
  };
}
