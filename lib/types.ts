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
    lifestyle: { diet: string[]; exercise: string[]; other: string[] };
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
