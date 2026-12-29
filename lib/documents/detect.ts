/**
 * lib/documents/detect.ts — ZERO-COST, code-only guess at whether a document's
 * text is a discharge summary, prescription or scan report. It only decides
 * whether the (paid) explanation call is worth making; the model then confirms
 * the type. No marker → no call, so a random non-medical PDF costs nothing and
 * is never sent anywhere.
 *
 * When the text ALSO looks like a lab report (`looksLikeLab`), only strong
 * markers count, so an ordinary lab report never leaves the lab path.
 */
import type { DocumentType } from "@/lib/documents/types";

const LAB_UNIT_RE = /(mg\/dl|g\/dl|gm\/dl|mmol\/l|µmol\/l|umol\/l|ng\/ml|pg\/ml|miu\/l|µiu\/ml|uiu\/ml|iu\/l|\bu\/l\b|meq\/l|\/cumm|\/cmm)/i;
const DISCHARGE_TITLE_RE = /\bdischarge\s+(summary|card|report|certificate)\b/i;
const ADMITTED_RE = /\bdate\s+of\s+admission\b|\badmission\s+date\b|\bd\.?o\.?a\.?\s*[:\-]/i;
const DISCHARGED_RE = /\bdate\s+of\s+discharge\b|\bdischarge\s+date\b|\bd\.?o\.?d\.?\s*[:\-]/i;
const MODALITY_RE = /\b(x-?ray|radiograph|ultrasound|ultrasonograph\w*|sonograph\w*|usg|ct\s+(scan|of)|computed\s+tomograph\w*|hrct|cect|mri|magnetic\s+resonance|mammograph\w*|doppler|echocardiograph\w*|dexa)\b/i;
const READING_RE = /\b(impression|findings)\b/i;
const DRUG_LINE_RE = /^\s*(?:\d+[.)]\s*)?(?:tab|cap|syp|syr|inj|oint|tablet|capsule|syrup|injection)\b\.?\s+[A-Za-z]/gim;
const RX_RE = /(^|\n)\s*(℞|rx\b)|\bprescription\b/i;

export function narrativeHint(rawText: string, looksLikeLab: boolean): DocumentType | null {
  const text = rawText ?? "";
  if (text.trim().length < 40) return null;
  const head = text.slice(0, 1500);
  const admitted = ADMITTED_RE.test(text);
  const discharged = DISCHARGED_RE.test(text);

  if (DISCHARGE_TITLE_RE.test(head) || (admitted && discharged)) return "discharge_summary";

  const hasLabUnits = LAB_UNIT_RE.test(text);
  if (MODALITY_RE.test(text) && READING_RE.test(text) && !hasLabUnits) return "radiology_report";

  const drugLines = (text.match(DRUG_LINE_RE) ?? []).length;
  const rx = RX_RE.test(text);
  if (!hasLabUnits && (drugLines >= 2 || (rx && drugLines >= 1))) return "prescription";

  if (looksLikeLab) return null;

  // Weaker markers, only for text that failed the lab-report gate anyway.
  if (/\bdischarged\b|\badmitted\b/i.test(text)) return "discharge_summary";
  if (MODALITY_RE.test(text)) return "radiology_report";
  if (drugLines >= 1 || rx) return "prescription";
  return null;
}
