/**
 * lib/pipeline/structured-extract.ts — LAYER 1: schema-constrained extraction.
 *
 * Gemini reads the (PII-stripped) document text and returns rows conforming to
 * EXTRACTION_SCHEMA via constrained decoding (responseMimeType application/json +
 * responseSchema). No regex reassembly. Field order identity → evidence → derived
 * (see extraction-schema.ts). Three attempts with exponential backoff (X8); on
 * total failure returns null so the caller falls through to Layer 4 (regex).
 *
 * Reuses the provider's key-failover (primary → fallback) — no second failover.
 * Token counts are logged with a greppable [extract2] prefix for wrangler tail.
 * Never logs the document text, the key, or the model response.
 */
import { GoogleGenerativeAI, type ResponseSchema } from "@google/generative-ai";
import { callWithKeyFailover, responseModelVersion } from "@/lib/ai/providers/gemini";
import { EXTRACTION_SCHEMA, type ExtractedRow } from "@/lib/pipeline/extraction-schema";

const MODEL_IDS = { flash: "gemini-flash-latest", pro: "gemini-pro-latest" } as const;
const BACKOFF_MS = [500, 1000, 2000];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The system prompt — implemented VERBATIM per EXTRACTION2 spec. */
export const SYSTEM_PROMPT = `You extract lab test results from a medical report.

WHAT COUNTS AS A PARAMETER:
A parameter is a measured test with a numeric result. Examples:
Haemoglobin, Total Cholesterol, TSH, Vitamin D (25-OH).

WHAT IS NOT A PARAMETER — never emit these as rows:
- The laboratory's name or brand (e.g. "1mg", "TATA 1mg", "Medplus", "SRL", "Dr Lal PathLabs", "Thyrocare", "Apollo")
- A method name (e.g. "HPLC", "Hexokinase", "Enzymatic", "HD focussed DC Detection")
- A panel or section heading (e.g. "LIPID PROFILE", "COMPLETE BLOOD COUNT", "Interpretation of Results")
- A page header, footer, address, phone number or accreditation mark
- Anything without a numeric result

REFERENCE RANGES — read what the lab printed:
Labs print ranges in many shapes. All of these are valid ranges and you must parse the TARGET (healthy/normal/desirable) band:

  "3.5 - 8.5"                          → refLow 3.5,  refHigh 8.5
  "1.5-4.0"                            → refLow 1.5,  refHigh 4.0
  "70-100"                             → refLow 70,   refHigh 100
  "< 200"                              → refLow null, refHigh 200
  ">= 40"                              → refLow 40,   refHigh null
  ">/= 240"                            → refLow 240,  refHigh null
  "200–239" (en-dash)                  → refLow 200,  refHigh 239
  "Deficiency:< 20, Insufficiency:20-29,
   Sufficiency:30 - 100,
   Toxicity possible:> 100"            → refLow 30,   refHigh 100 (Sufficiency is the target)
  "Low (desirable): < 200,
   Moderate: 200-239, High: >= 240"    → refLow null, refHigh 200 (desirable is the target)
  "Normal: <150, Borderline: 150-199"  → refLow null, refHigh 150

The target band is the one labelled: normal, desirable, sufficiency, optimal, low risk, target, or reference. When a lab prints several named bands, put the FULL band text in refText and the TARGET band's numbers in refLow/refHigh.

A PLAIN two-number range "A - B" (or "A-B") always yields refLow A AND refHigh B — including when A is 0. Do NOT drop the lower bound:
  "0-5.7"                              → refLow 0,    refHigh 5.7
  "0 - 40"                             → refLow 0,    refHigh 40

QUALITATIVE RESULTS — many tests are not numbers:
Urine tests, serology, microbiology and several panels report text results. Set resultType "qualitative", value null, and put the printed result in valueText. Examples you will encounter:
  "HIV I & II  Non-Reactive"     → qualitative, valueText "Non-Reactive"
  "Urine Protein  Nil"           → qualitative, valueText "Nil"
  "Blood Group  B Positive"      → qualitative, valueText "B Positive"
  "Dengue NS1  Negative"         → qualitative, valueText "Negative"
  "Urine Appearance  Clear"      → qualitative, valueText "Clear"
Never coerce a qualitative result into a number. A dropped test is a silent failure the user will notice.

DETECTION-LIMIT VALUES:
Labs print "<0.10", ">1000", "<5" when a result is beyond the instrument's range. Set valueOperator accordingly and store BOTH the number in value and the printed string in valueText:
  "TSH  <0.005 µIU/mL"   → value 0.005, valueOperator lessThan, valueText "<0.005"
  "D-Dimer  >10000 ng/mL" → value 10000, valueOperator greaterThan, valueText ">10000"
A "<0.005" stored as plain 0.005 is a clinically material error.

NUMBER FORMATTING:
Indian reports may print thousands separators ("1,50,000" or "150,000"). Parse the numeric value correctly (150000). Decimal commas do not occur in Indian lab reports — a comma is always a separator, never a decimal point.

REPEATED PARAMETERS:
A report may print the same test twice — a summary page and a detail page, or a genuine repeat test at a different time. Emit BOTH rows with their own sourceText. Deduplication happens downstream in code, not here.

WHEN THERE IS NO RANGE:
If the lab printed no reference range for a parameter, set refLow null, refHigh null and refText null. Never supply a range from your own knowledge. A missing range is correct and safe; an invented one is a serious error.

RANGES IN A TABLE BY AGE OR SEX:
Some labs print "See Index", "Refer table" or nothing in a test's range column, and print a table of ranges by age and/or sex just below that test (for example Testosterone: age bands × Female/Male). When that happens, use the patient's age and sex as printed on THIS report (e.g. "Age/Gender: 46Y 7M 5D /Male") to pick the ONE matching row and column. Set refLow and refHigh from that cell, set refText to that cell's range exactly as printed (e.g. "6.3 - 17.8"), and set rangeFromTable true. If the report does not print the age or the sex the table needs, or no row clearly matches, or the table is for a different test, leave the range null and rangeFromTable false. Never use a table from your own knowledge. In every other case rangeFromTable is false.

LAB NOTES:
Some labs print a short interpretation note right under one test (e.g. under HOMA IR: "HOMA-IR above 2.5 suggests insulin resistance…"). Copy that note verbatim into labNote for that test only. Leave labNote null when there is none — most tests have none. Never put the reference range, its bands, a method name, or a note about the whole report in labNote, and never write a note yourself.

UNITS:
Copy the unit as printed, joining it if the lab split it across lines ("Millions/" + "cumm" → "Millions/cumm"). Indian units such as Lakhs/cumm and Millions/cumm are valid — do not convert them.

sourceText:
For every row, copy the exact contiguous span of the document that contains that parameter. It must appear verbatim in the input. This is how the system verifies you did not invent anything.

confidence:
"high"   — name, value and range all unambiguous
"medium" — value clear, range ambiguous or absent
"low"    — you are unsure this is a parameter at all`;

export interface StructuredInvokeResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
  modelVersion?: string;
}

/** 31 Dec 2026 — what the reading call used, so the report's cost is complete. */
export interface StructuredUsage {
  tokensIn: number;
  tokensOut: number;
  modelVersion?: string;
  attempts: number;
}

/** One schema-constrained invocation against ONE key. Injectable for tests. */
export type StructuredInvoke = (
  key: string,
  system: string,
  documentText: string,
  model: "flash" | "pro",
  opts?: ReadingOptions,
) => Promise<StructuredInvokeResult>;

/** 31 Dec 2026 — reading options (switch reading_low_thinking). */
export interface ReadingOptions {
  thinking?: "low";
  /** 31 Dec 2026 — read again ONLY these tests (their first copy failed the check). */
  onlyNames?: string[];
  /** 31 Dec 2026 — the (scrubbed) text of each PDF page, to find each test's page. */
  pages?: string[];
}

/** The extra instruction for a focused second read. */
export function focusInstruction(names: string[]): string {
  const list = names.map((n) => `- ${n.replace(/\s+/g, " ").trim().slice(0, 80)}`).join("\n");
  return `\n\nSECOND READ — ONLY THESE TESTS:\nAn earlier read of this document returned the tests below, but their sourceText could not be found in the document. Return rows ONLY for these tests (nothing else). For each, copy sourceText character for character from the input — same spaces, symbols and line order — choosing the shortest span that holds the name, value, unit and range. If a test is not in the document, leave it out.\n${list}`;
}

const realStructuredInvoke: StructuredInvoke = async (key, system, documentText, model, opts = {}) => {
  const genAI = new GoogleGenerativeAI(key);
  const build = (withThinking: boolean) =>
    genAI.getGenerativeModel({
      model: MODEL_IDS[model],
      systemInstruction: system,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: EXTRACTION_SCHEMA as unknown as ResponseSchema,
        ...(withThinking && opts.thinking ? { thinkingConfig: { thinkingLevel: opts.thinking } } : {}),
      } as never,
    });
  let result;
  try {
    result = await build(true).generateContent(documentText);
  } catch (e) {
    // A model that rejects the thinking setting is asked again without it.
    if (!opts.thinking || !/thinking/i.test(String((e as Error)?.message))) throw e;
    result = await build(false).generateContent(documentText);
  }
  const usage = result.response.usageMetadata;
  return {
    text: result.response.text(),
    tokensIn: usage?.promptTokenCount ?? 0,
    // Thinking tokens are billed as output, so they count too.
    tokensOut: (usage?.candidatesTokenCount ?? 0) + ((usage as { thoughtsTokenCount?: number } | undefined)?.thoughtsTokenCount ?? 0),
    modelVersion: responseModelVersion(result.response),
  };
};

/** Parse the model's JSON into rows. Throws on malformed JSON (→ retry). */
function parseRows(text: string): ExtractedRow[] {
  const parsed = JSON.parse(text) as { parameters?: unknown };
  if (!parsed || !Array.isArray(parsed.parameters)) {
    throw new Error("response has no parameters array");
  }
  return parsed.parameters as ExtractedRow[];
}

/**
 * LAYER 1 entry. Returns the extracted rows, or null after three failed attempts
 * (the signal to fall through to Layer 4). An empty document returns [] (not an
 * error). Never throws to the caller.
 */
export async function structuredExtract(
  documentText: string,
  invoke: StructuredInvoke = realStructuredInvoke,
  model: "flash" | "pro" = "flash",
  onUsage?: (u: StructuredUsage) => void,
  opts: ReadingOptions = {},
): Promise<ExtractedRow[] | null> {
  if (!documentText || !documentText.trim()) return [];
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { value, keyUsed } = await callWithKeyFailover(
        (key) => invoke(key, opts.onlyNames?.length ? SYSTEM_PROMPT + focusInstruction(opts.onlyNames) : SYSTEM_PROMPT, documentText, model, opts),
        `extract2:${model}`,
      );
      onUsage?.({ tokensIn: value.tokensIn, tokensOut: value.tokensOut, modelVersion: value.modelVersion, attempts: attempt + 1 });
      const rows = parseRows(value.text);
      console.log(
        `[extract2] rows=${rows.length} tokensIn=${value.tokensIn} tokensOut=${value.tokensOut} key=${keyUsed} attempt=${attempt + 1}`,
      );
      return rows;
    } catch (err) {
      lastErr = err;
      console.error(`[extract2] attempt ${attempt + 1} failed: ${(err as Error)?.message ?? "unknown"}`);
      if (attempt < BACKOFF_MS.length - 1) await sleep(BACKOFF_MS[attempt]);
    }
  }
  console.error(
    `[extract2] all 3 attempts failed — falling through to Layer 4 (regex). cause=${(lastErr as Error)?.message ?? "unknown"}`,
  );
  return null;
}
