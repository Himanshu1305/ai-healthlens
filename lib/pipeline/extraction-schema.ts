/**
 * lib/pipeline/extraction-schema.ts — the Layer 1 (schema-constrained extraction)
 * JSON schema and its row type. EXTRACTION2.
 *
 * FIELD ORDER IS DELIBERATE, NOT COSMETIC. A production finding from document-
 * extraction pipelines running Gemini with a native schema: EMISSION ORDER
 * CONTROLS CORRECTNESS. Order the fields identity → evidence → derived. Asking for
 * a parsed value BEFORE the raw text it came from produces worse results, because
 * the model commits to a number before grounding it. So: `name` (identity) is
 * emitted first, then `sourceText` (evidence — grounds everything below), then the
 * derived fields (resultType, value, unit, ranges…). `propertyOrdering` pins this
 * for the constrained decoder.
 *
 * Passed to @google/generative-ai as `generationConfig.responseSchema` with
 * `responseMimeType: "application/json"` — a finite-state-machine constrained
 * decoder masks invalid tokens at generation time, so the output is schema-valid
 * BY CONSTRUCTION. (Shape is guaranteed; correctness is not — that is Layer 2's job.)
 */

/** The typed row Layer 1 returns (mirrors EXTRACTION_SCHEMA.parameters.items). */
export interface ExtractedRow {
  // ---- IDENTITY ----
  name: string;
  // ---- EVIDENCE (grounds everything below) ----
  sourceText: string;
  // ---- DERIVED ----
  resultType: "numeric" | "qualitative";
  value: number | null;
  valueText: string | null;
  valueOperator: "none" | "lessThan" | "greaterThan";
  unit: string | null;
  refLow: number | null;
  refHigh: number | null;
  refText: string | null;
  /** 31 Dec 2026 — the range was picked from the lab's age/sex table printed
   *  for this test (the row's own range cell said "See Index" or similar). */
  rangeFromTable?: boolean | null;
  /** 30 Dec 2026 — a note the lab printed for THIS test, verbatim; null when none. */
  labNote?: string | null;
  confidence: "high" | "medium" | "low";
}

export interface StructuredExtractionResult {
  parameters: ExtractedRow[];
}

/**
 * The response schema (OpenAPI-3.0 subset the SDK accepts as `responseSchema`,
 * with the Gemini `propertyOrdering` extension). Defined as a plain object so it is
 * usable both as the SDK schema and in tests; cast to the SDK type at the call site.
 */
export const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    parameters: {
      type: "array",
      items: {
        type: "object",
        properties: {
          // ---- IDENTITY (emitted first) ----
          name: {
            type: "string",
            description:
              "The test name exactly as printed. NOT the lab name, NOT a section heading, NOT a method name.",
          },
          // ---- EVIDENCE (emitted second — grounds everything below) ----
          sourceText: {
            type: "string",
            description:
              "The exact contiguous text from the document that contains this parameter's name, value, unit and range. Copy it verbatim. Do not paraphrase or reformat.",
          },
          // ---- DERIVED (emitted last, grounded in sourceText) ----
          resultType: {
            type: "string",
            enum: ["numeric", "qualitative"],
            description:
              "numeric = a measured number. qualitative = a text result such as Negative, Positive, Reactive, Non-Reactive, Not Detected, Absent, Present, Trace, Normal, Abnormal, Nil, Clear, Turbid.",
          },
          value: {
            type: "number",
            nullable: true,
            description: "The number, when resultType is numeric. Null when qualitative.",
          },
          valueText: {
            type: "string",
            nullable: true,
            description:
              "The result exactly as printed, when resultType is qualitative (e.g. 'Negative', 'Not Detected'). Also set for numerics printed with an operator such as '<0.10' or '>1000' — store the full string here AND the number in value.",
          },
          valueOperator: {
            type: "string",
            enum: ["none", "lessThan", "greaterThan"],
            description:
              "'<0.10' → lessThan with value 0.10. '>1000' → greaterThan with value 1000. Otherwise 'none'. Below/above detection limits are common and must never be stored as a plain number.",
          },
          unit: { type: "string", nullable: true },
          refLow: { type: "number", nullable: true },
          refHigh: { type: "number", nullable: true },
          refText: {
            type: "string",
            nullable: true,
            description:
              "The full reference range text as printed, including every named band if the lab prints bands.",
          },
          rangeFromTable: {
            type: "boolean",
            nullable: true,
            description:
              "true ONLY when this test's own range cell gave no numbers (e.g. 'See Index', 'Refer table') and you took refLow/refHigh from a table of ranges by age and/or sex that the lab printed for this test, using the age and sex printed on this report. Otherwise false.",
          },
          labNote: {
            type: "string",
            nullable: true,
            description:
              "A short interpretation note or comment the lab printed specifically for THIS test (for example a paragraph under HOMA IR saying what the score means), copied verbatim. Null when the lab printed none. Never the reference range or its bands, never a method, never a page footer or a note about the whole report.",
          },
          confidence: {
            type: "string",
            enum: ["high", "medium", "low"],
          },
        },
        required: [
          "name", "sourceText", "resultType", "value", "valueText",
          "valueOperator", "unit", "refLow", "refHigh", "refText", "rangeFromTable", "labNote", "confidence",
        ],
        propertyOrdering: [
          "name", "sourceText", "resultType", "value", "valueText",
          "valueOperator", "unit", "refLow", "refHigh", "refText", "rangeFromTable", "labNote", "confidence",
        ],
      },
    },
  },
  required: ["parameters"],
} as const;
