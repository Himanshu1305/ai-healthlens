/**
 * lib/pipeline/ocr.ts — Google Document AI (Form Parser) OCR integration.
 *
 * Authenticates using the service-account JSON held in the
 * GOOGLE_APPLICATION_CREDENTIALS_JSON env var (a JSON string — parsed in memory,
 * NEVER written to disk: there is no runtime filesystem on Cloudflare Workers,
 * and the key must never be persisted). Sends a document to the Form Parser
 * processor and returns structured OCR output with confidence scores.
 *
 * NEVER logs document content, extracted health data, or the credentials.
 *
 * After a successful extraction the pipeline deletes the intake file from
 * Supabase Storage immediately (belt-and-suspenders with the bucket TTL) and
 * stores an encrypted snapshot of the raw text for a bounded reproducibility
 * window.
 */
// IMPORTANT: `@google-cloud/documentai` is a heavy Node gRPC client that is NOT
// compatible with the Cloudflare Workers runtime, and a *value* (top-level)
// import of it pulls the whole package into the module-evaluation graph of any
// route that transitively imports this file (e.g. /api/reports/process via
// runPipeline → runOcr). Under OpenNext that breaks the route bundle and the
// handler export resolves to undefined at runtime ("handlerNN is not a
// function"). Keep this a TYPE-ONLY import (erased at compile time) and load
// the client lazily inside makeDocAiClient(). See PROJECT_CONTEXT lesson.
import type { DocumentProcessorServiceClient, protos } from "@google-cloud/documentai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { encrypt } from "@/lib/crypto/fields";
import type {
  OcrResult,
  OcrPage,
  OcrTable,
  OcrFormField,
} from "@/lib/types";

export type { OcrResult, OcrPage, OcrTable, OcrFormField } from "@/lib/types";

type IDocument = protos.google.cloud.documentai.v1.IDocument;
type IDocumentPage = protos.google.cloud.documentai.v1.Document.IPage;
type ILayout = protos.google.cloud.documentai.v1.Document.Page.ILayout;

export interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
  project_id?: string;
  [key: string]: unknown;
}

/**
 * Parse the service-account JSON string. Throws a clear, credential-free error
 * if the value is absent, empty, or not valid JSON with the expected shape.
 */
export function parseCredentials(jsonString: string): ServiceAccountCredentials {
  if (!jsonString || !jsonString.trim()) {
    throw new Error(
      "GOOGLE_APPLICATION_CREDENTIALS_JSON is empty — service account required",
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error(
      "GOOGLE_APPLICATION_CREDENTIALS_JSON is not valid JSON",
    );
  }
  if (
    !parsed ||
    typeof parsed !== "object" ||
    typeof (parsed as ServiceAccountCredentials).client_email !== "string"
  ) {
    throw new Error(
      "GOOGLE_APPLICATION_CREDENTIALS_JSON missing client_email — bad service account",
    );
  }
  return parsed as ServiceAccountCredentials;
}

function getCredentials(): ServiceAccountCredentials {
  return parseCredentials(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON ?? "");
}

/** Resolve the fully-qualified Document AI processor resource name. */
function processorName(): string {
  const project = process.env.GOOGLE_CLOUD_PROJECT_ID;
  const location = process.env.DOCAI_PROCESSOR_LOCATION;
  const processor = process.env.DOCAI_PROCESSOR_ID;
  if (!project || !location || !processor) {
    throw new Error(
      "Document AI not configured — set GOOGLE_CLOUD_PROJECT_ID, DOCAI_PROCESSOR_LOCATION, DOCAI_PROCESSOR_ID",
    );
  }
  return `projects/${project}/locations/${location}/processors/${processor}`;
}

/**
 * Build a client using the in-memory credentials (never a key file path).
 *
 * ASYNC + lazy `import()`: the `@google-cloud/documentai` package is only pulled
 * in here, at actual OCR-call time, so it never enters the top-level evaluation
 * graph of the route module (which would break OpenNext/Workers bundling — see
 * the top-of-file note). Credentials are still validated synchronously first so
 * a misconfiguration rejects before the dynamic import runs.
 */
export async function makeDocAiClient(): Promise<DocumentProcessorServiceClient> {
  const creds = getCredentials();
  const location = process.env.DOCAI_PROCESSOR_LOCATION ?? "us";
  // Regional endpoint: non-"us" processors require a location-scoped apiEndpoint.
  const apiEndpoint =
    location === "us"
      ? "us-documentai.googleapis.com"
      : `${location}-documentai.googleapis.com`;
  const { DocumentProcessorServiceClient } = await import("@google-cloud/documentai");
  return new DocumentProcessorServiceClient({
    credentials: {
      client_email: creds.client_email,
      private_key: creds.private_key,
    },
    projectId: creds.project_id ?? process.env.GOOGLE_CLOUD_PROJECT_ID,
    apiEndpoint,
    // gRPC does not run on the Workers runtime — force the REST/HTTP transport.
    fallback: true,
  });
}

// --- Document → OcrResult mapping (pure; exported for unit testing). ----------

/** Resolve the text a layout references via its text anchor segments. */
function textFromLayout(layout: ILayout | null | undefined, fullText: string): string {
  const anchor = layout?.textAnchor;
  if (!anchor?.textSegments?.length) return "";
  let out = "";
  for (const seg of anchor.textSegments) {
    const start = Number(seg.startIndex ?? 0);
    const end = Number(seg.endIndex ?? 0);
    out += fullText.slice(start, end);
  }
  return out.trim();
}

function layoutConfidence(layout: ILayout | null | undefined): number {
  const c = layout?.confidence;
  return typeof c === "number" && Number.isFinite(c) ? c : 0;
}

function mapTables(page: IDocumentPage, fullText: string): OcrTable[] {
  const tables: OcrTable[] = [];
  for (const t of page.tables ?? []) {
    const headers: string[] = [];
    for (const hr of t.headerRows ?? []) {
      for (const cell of hr.cells ?? []) {
        headers.push(textFromLayout(cell.layout, fullText));
      }
    }
    const rows: string[][] = [];
    for (const br of t.bodyRows ?? []) {
      const row: string[] = [];
      for (const cell of br.cells ?? []) {
        row.push(textFromLayout(cell.layout, fullText));
      }
      rows.push(row);
    }
    tables.push({ headers, rows, confidence: layoutConfidence(t.layout) });
  }
  return tables;
}

function mapFormFields(page: IDocumentPage, fullText: string): OcrFormField[] {
  const fields: OcrFormField[] = [];
  for (const f of page.formFields ?? []) {
    const name = textFromLayout(f.fieldName, fullText).replace(/:$/, "").trim();
    const value = textFromLayout(f.fieldValue, fullText);
    const nameConf = layoutConfidence(f.fieldName);
    const valConf = layoutConfidence(f.fieldValue);
    // A form field's confidence is the weaker of its name/value confidences.
    const confidence = Math.min(nameConf || valConf, valConf || nameConf);
    fields.push({
      name,
      value,
      confidence: Number.isFinite(confidence) ? confidence : 0,
    });
  }
  return fields;
}

/** Average token confidence across the whole document (0 when no tokens). */
function computeAvgConfidence(doc: IDocument): number {
  let sum = 0;
  let count = 0;
  for (const page of doc.pages ?? []) {
    for (const tok of page.tokens ?? []) {
      const c = tok.layout?.confidence;
      if (typeof c === "number" && Number.isFinite(c)) {
        sum += c;
        count += 1;
      }
    }
  }
  return count === 0 ? 0 : sum / count;
}

/** Map a raw Document AI `Document` into our structured `OcrResult`. */
export function documentToOcrResult(doc: IDocument): OcrResult {
  const fullText = doc.text ?? "";
  const pages: OcrPage[] = (doc.pages ?? []).map((page, i) => ({
    pageNumber:
      typeof page.pageNumber === "number" && page.pageNumber > 0
        ? page.pageNumber
        : i + 1,
    tables: mapTables(page, fullText),
    formFields: mapFormFields(page, fullText),
  }));
  return {
    rawText: fullText,
    pages,
    avgConfidence: computeAvgConfidence(doc),
  };
}

export interface RunOcrParams {
  fileBuffer: Buffer;
  mimeType: string;
  reportId: string;
  /** Injectable for tests; defaults to a real Document AI client. */
  client?: Pick<DocumentProcessorServiceClient, "processDocument">;
}

/**
 * Send a document to Document AI and return structured OCR output.
 * Throws with the report id embedded so the pipeline can set
 * failure_stage='ocr' — never surfaces the raw provider error to the user.
 */
export async function runOcr(params: RunOcrParams): Promise<OcrResult> {
  const { fileBuffer, mimeType, reportId } = params;
  const name = processorName();
  const client = params.client ?? (await makeDocAiClient());

  try {
    const [result] = await client.processDocument({
      name,
      rawDocument: {
        content: fileBuffer.toString("base64"),
        mimeType,
      },
      // Imageless mode: we only consume text/tables/form-fields/tokens (never
      // page image bytes), and it raises the synchronous page limit from 15 to
      // 30 — real multi-page lab reports (e.g. 18 pages) exceed the default.
      imagelessMode: true,
    });
    const doc = result.document;
    if (!doc) {
      throw new Error("no document returned");
    }
    return documentToOcrResult(doc);
  } catch (err) {
    // Never log document content; the message carries only the report id.
    console.error(`[ocr] Document AI failed for report=${reportId}`);
    throw new Error(
      `ocr_failed:${reportId}:${(err as Error)?.message ?? "unknown"}`,
    );
  }
}

/**
 * Delete the intake file after successful extraction. Belt-and-suspenders with
 * the bucket TTL — a deletion failure is logged but NEVER crashes the pipeline.
 */
export async function deleteIntakeFile(
  supabase: SupabaseClient,
  storagePath: string,
): Promise<boolean> {
  try {
    const { error } = await supabase.storage.from("intake").remove([storagePath]);
    if (error) {
      console.error(`[ocr] intake delete failed: ${error.message}`);
      return false;
    }
    console.log(`[ocr] intake file deleted`);
    return true;
  } catch (err) {
    console.error(`[ocr] intake delete threw: ${(err as Error)?.message}`);
    return false;
  }
}

/**
 * Store an encrypted snapshot of the raw OCR text for a bounded (30-day)
 * reproducibility window. Encrypted with the field-encryption key; purge_after
 * is set so a scheduled job can hard-delete it.
 */
export async function storeOcrSnapshot(
  supabase: SupabaseClient,
  reportId: string,
  rawText: string,
): Promise<void> {
  // Column is bytea — send a Postgres hex bytea literal (`\x<hex>`) of the
  // encrypted composite so PostgREST stores it verbatim.
  const composite = encrypt(rawText);
  const encrypted_text = "\\x" + Buffer.from(composite, "utf8").toString("hex");
  const purge_after = new Date(
    Date.now() + 30 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const { error } = await supabase.from("ocr_snapshots").insert({
    report_id: reportId,
    encrypted_text,
    key_version: 1,
    purge_after,
  });
  if (error) {
    // Snapshot is for reproducibility only — log, do not crash the pipeline.
    console.error(`[ocr] snapshot store failed for report=${reportId}`);
  }
}
