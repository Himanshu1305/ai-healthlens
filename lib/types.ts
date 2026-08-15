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
  | "failed";

export type Flag =
  | "low"
  | "high"
  | "borderline_low"
  | "borderline_high"
  | "normal"
  | "unparsed"
  | "critical_low"
  | "critical_high";

export interface CandidateRow {
  rawName: string;
  rawValue: string;
  unit?: string;
  printedRangeLow?: number;
  printedRangeHigh?: number;
  confidence: number;
  sourceLocation: string;
  qualityFlags: string[];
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
  matchMethod: "exact" | "synonym" | "fuzzy" | "unmatched";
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
  }>;
  overallLifestyle: {
    diet: string[];
    exercise: string[];
    yoga: string[];
    sleep: string[];
  };
  doctorDiscussionPoints: string[];
  language: "en" | "hi";
}
