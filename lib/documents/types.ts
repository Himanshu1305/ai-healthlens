/** Shared shapes for explained (non-lab) medical documents. */
export const DOCUMENT_TYPES = ["discharge_summary", "prescription", "radiology_report"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export function isDocumentType(v: unknown): v is DocumentType {
  return typeof v === "string" && (DOCUMENT_TYPES as readonly string[]).includes(v);
}

export interface DocumentExplanationData {
  summary: string[];
  keyFindings: { quote: string; meaning: string | null }[];
  terms: { term: string; explanation: string }[];
  /** Name as written + general use of its class. There is deliberately NO
   *  instruction/dose field: the safety line is fixed, translated UI text. */
  medicines: { name: string; usedFor: string | null }[];
  followUp: string[];
  questions: string[];
}
