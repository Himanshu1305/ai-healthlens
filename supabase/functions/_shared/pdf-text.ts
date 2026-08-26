/**
 * supabase/functions/_shared/pdf-text.ts — local PDF text extraction.
 *
 * Runs inside the Deno Edge Function AND is unit-tested in Node (vitest). The
 * `unpdf` import is a BARE specifier: Node resolves it from node_modules; Deno
 * resolves it via the functions import map (supabase/functions/deno.json →
 * "unpdf": "npm:unpdf"). No `npm:` prefix and no `.ts` extension in source, so
 * `tsc` and vitest are both happy.
 *
 * This REPLACES Google Document AI. It runs on our own server (the Edge
 * Function), makes NO external/network call, and costs nothing per page — a
 * stronger privacy posture than sending the raw PDF (with full PII) to a
 * third-party OCR API.
 *
 * Pure-ish (no network, no clock). NEVER throws on a malformed PDF — it returns
 * an empty shape so the pipeline can fail cleanly with a real reason.
 */
import { extractText, getDocumentProxy } from "unpdf";

export interface ExtractedPdf {
  rawText: string;
  pageCount: number;
  perPageText: string[];
}

const EMPTY: ExtractedPdf = { rawText: "", pageCount: 0, perPageText: [] };

/**
 * Extract text from a PDF's bytes. Returns merged rawText, the page count, and
 * per-page text. On ANY failure (corrupt bytes, encrypted PDF, empty buffer)
 * returns the empty shape — it never throws.
 */
export async function extractPdfText(bytes: Uint8Array): Promise<ExtractedPdf> {
  if (!bytes || bytes.length === 0) return { ...EMPTY };
  try {
    const pdf = await getDocumentProxy(bytes);
    // Per-page first (array), then join for the merged rawText — one parse.
    const perPage = await extractText(pdf, { mergePages: false });
    const perPageText: string[] = Array.isArray(perPage.text)
      ? perPage.text.map((t) => (typeof t === "string" ? t : String(t ?? "")))
      : [String(perPage.text ?? "")];
    const pageCount =
      typeof perPage.totalPages === "number" && perPage.totalPages > 0
        ? perPage.totalPages
        : perPageText.length;
    const rawText = perPageText.join("\n").trim();
    return { rawText, pageCount, perPageText };
  } catch {
    // Malformed / encrypted / unreadable → clean empty shape, never a throw.
    return { ...EMPTY };
  }
}
