/**
 * lib/types.ts — core domain types.
 *
 * These are the canonical shapes for the report pipeline. EXTEND these types
 * (add fields / add new types) but NEVER rename the existing members: other
 * layers (DB check constraints, safety layer, AI prompts) mirror these names.
 */

export type ReportStatus =
  | "queued"
  | "ocr"
  | "extracting"
  | "analyzing"
  | "complete"
  | "failed"
  // MULTIPAGE Part B — the extraction-review pause: candidates are extracted and
  // awaiting the user's confirmation/correction before the (final) analysis call.
  | "review";

export type Flag =
  | "low"
  | "high"
  | "borderline_low"
  | "borderline_high"
  | "normal"
  | "unparsed"
  | "critical_low"
  | "critical_high";

/**
 * A `reports` table row (the fields the app reads). Day 9 added the three
 * locally-derived metadata fields below — all nullable:
 *   report_date   — the sample-drawn date parsed from the report (NOT the upload
 *                   time, which is created_at). Null when the report prints no
 *                   date — we never invent one.
 *   lab_name      — the laboratory's business name (plain text; not personal
 *                   data). Null when no recognised lab name is found.
 *   panel_summary — the panel keys present in the report (e.g. ['cbc','lipid']),
 *                   derived in code from matched parameter IDs — never by AI.
 *   patient_name  — the person the report is FOR, extracted from the report
 *                   (Gemini vision for images, report-meta for PDFs). STORED
 *                   ENCRYPTED (lib/crypto/fields.ts). Displayed to the user and on
 *                   the doctor PDF; NEVER sent to the AI analysis. Null when the
 *                   report prints no readable name — we never invent one.
 */
export interface ReportRecord {
  id: string;
  owner_id: string | null;
  member_id: string | null;
  report_type: string;
  status: ReportStatus;
  failure_stage: string | null;
  created_at: string;
  report_date: string | null;
  lab_name: string | null;
  panel_summary: string[] | null;
  patient_name: string | null;
  /**
   * FIXES2 Phase 4 — the patient's coarse age BAND (e.g. '40-49') and sex, both
   * extracted FROM the report (never collected, never inferred). age_band is a
   * BAND, never the exact age. Null when the report prints nothing readable. Used
   * to make doctor questions and content age/sex specific where citable; reaches
   * the AI only via the frozen pii-strip allowlist (as a band + normalised sex).
   */
  age_band?: string | null;
  sex?: string | null;
  model_used?: string | null;
  tokens_in?: number | null;
  tokens_out?: number | null;
  cost_usd?: number | null;
}

// --- Day 7: clinical direction + grouped doctor questions. -------------------
/**
 * Whether higher/lower is generally better for a parameter, or whether the body
 * keeps it in a balance. DEFAULT is "balance" — only set a direction where a
 * named body genuinely supports it. Direction is EDUCATIONAL CONTEXT: it never
 * overrides or contradicts the computed flag.
 */
export type Direction = "higher_is_better" | "lower_is_better" | "balance";

/**
 * The buckets doctor questions are grouped into (ordered as listed).
 * `about_changes` (FIXES2 finding 6) is the CROSS-REPORT "what changed since your
 * last report" bucket — kept distinct from `about_retesting` so the gated
 * comparison questions never render a second "About retesting" heading beside the
 * free single-report set.
 */
export type QuestionGroupKey =
  | "about_this_result"
  | "what_to_do_next"
  | "about_retesting"
  | "about_changes"
  | "about_the_bigger_picture";

export const QUESTION_GROUP_ORDER: QuestionGroupKey[] = [
  "about_this_result",
  "what_to_do_next",
  "about_retesting",
  "about_changes",
  "about_the_bigger_picture",
];

export interface QuestionGroup {
  group: QuestionGroupKey;
  /** Ordered most-important-first. Never empty. */
  questions: string[];
}

export interface CandidateRow {
  rawName: string;
  rawValue: string;
  unit?: string;
  printedRangeLow?: number;
  printedRangeHigh?: number;
  /**
   * RANGES Phase 2 — the FULL printed range text as the lab wrote it, including
   * every band ("Desirable: <200 · Borderline: 200–239 · High: ≥240"). Stored in
   * report_parameters.ref_text so the results page can show all bands, not only
   * the desirable one that becomes ref_low/ref_high.
   */
  printedRangeText?: string;
  /** 30 Dec 2026 — the lab's own printed note for this test (verbatim), or null. */
  labNote?: string | null;
  confidence: number;
  sourceLocation: string;
  qualityFlags: string[];
  /**
   * MULTIPAGE Part B — which page (1-based) of a multi-image report this row was
   * transcribed from, for the extraction-review step's per-page attribution.
   * Absent for PDFs and single-image reports (page 1 implied). Carried through
   * canonicalisation on ParameterMatch.
   */
  sourcePage?: number;
  /**
   * EXTRACTION2 display fields (FINAL task-2). The value EXACTLY as printed
   * ("<0.005", "Non-Reactive") and its operator. Plaintext, non-PII (a number
   * with an operator, or a qualitative word — Layer 2 grounds it verbatim in the
   * source). Persisted to report_parameters.value_text / value_operator so the
   * results card can show a detection-limit `<0.005` (not a bare `0.005`) and a
   * qualitative result as text. `valueOperator: "none"` = an ordinary numeric.
   */
  valueText?: string | null;
  valueOperator?: "none" | "lessThan" | "greaterThan";
}

// --- OCR (Document AI) output shapes (Day 4). ---------------------------------
export interface OcrFormField {
  name: string;
  value: string;
  confidence: number;
  boundingBox?: string; // source location for audit
}

export interface OcrTable {
  headers: string[];
  rows: string[][];
  confidence: number;
}

export interface OcrPage {
  pageNumber: number;
  tables: OcrTable[];
  formFields: OcrFormField[];
}

export interface OcrResult {
  rawText: string; // full document text
  pages: OcrPage[];
  avgConfidence: number; // average across all tokens
}

// --- Canonicalization (Day 4). ParameterMatch extends a raw CandidateRow. -----
export interface ParameterMatch extends CandidateRow {
  parameterId: string | null; // null = unmatched
  canonicalName: string | null;
  category: string | null;
  canonicalUnit: string | null;
  conversionFactor: number | null;
  canonicalValue: number | null; // after unit conversion
  refLow: number | null;
  refHigh: number | null;
  criticalLow: number | null;
  criticalHigh: number | null;
  refSource: string; // 'printed_range' | 'ICMR' | 'WHO' | 'none'
  flag: Flag;
  // NIGHT1 Task 1 — "alias" sits between exact and synonym: a curated alias→canonical map.
  matchMethod: "exact" | "alias" | "synonym" | "fuzzy" | "ai" | "unmatched";
}

export interface SanitizedContext {
  ageRange: string;
  sex: "male" | "female" | "unspecified";
  knownConditions: string[];
  reportType: "blood" | "urine" | "ecg_text" | "radiology_text";
  parameters: Array<{
    name: string;
    value: number;
    unit: string;
    refLow: number;
    refHigh: number;
    refSource: string;
    flag: Flag;
  }>;
}

export interface AnalysisOutput {
  summary: string;
  /**
   * Synthesis session (analysis v3): the warm, model-rephrased opening for the
   * report-level summary — a rephrase of the deterministic "what stands out"
   * (Part A). Optional so pre-v3 fixtures/consumers remain valid; when absent the
   * results page falls back to the deterministic Part A sentences.
   */
  reportSummary?: string;
  urgentCare: boolean;
  parameters: Array<{
    canonicalName: string;
    explanation: string;
    flagContext: string;
    lifestyle: {
      diet: string[];
      exercise: string[];
      other: string[];
      // Day 4: sleep guidance added to the per-parameter lifestyle block.
      sleep?: string[];
    };
    // Day 4 (analysis-v1): richer per-parameter fields from the model. Optional
    // so pre-Day-4 consumers/fixtures remain valid.
    whatItMeasures?: string;
    whatYourValueMeans?: string;
    questionsForDoctor?: string[];
    // Day 7 (analysis-v2): one plain-language sentence per parameter (no numbers,
    // no jargon) + the parameter's educational direction reflected honestly.
    inPlainWords?: string;
    direction?: Direction;
  }>;
  overallLifestyle: {
    diet: string[];
    exercise: string[];
    yoga: string[];
    sleep: string[];
  };
  doctorDiscussionPoints: string[];
  // Day 7 (analysis-v2): unlimited grouped doctor questions, ordered by
  // importance. Optional so pre-Day-7 fixtures/consumers remain valid.
  questionGroups?: QuestionGroup[];
  // CONTENT_NIGHT Task 9B (Option B): qualitative peripheral-smear / morphology
  // comments (e.g. RBCs "Normocytic Normochromic") — carried to the DOCTOR PDF
  // only, verbatim. NEVER a flag, ValueLine, summary count or doctor question:
  // there is nothing numeric to compare against. Absent when the report has none.
  labComments?: Array<{ name: string; text: string }>;
  language: "en" | "hi";
}
