/**
 * supabase/functions/_shared/pdf-text.ts — local PDF text extraction.
 *
 * Runs inside the Deno Edge Function AND is unit-tested in Node (vitest). The
 * `unpdf` import is a BARE specifier: Node resolves it from node_modules; Deno
 * resolves it via the bundle's npm: rewrite. No `.ts` extension in source, so
 * `tsc` and vitest are both happy.
 *
 * This REPLACES Google Document AI. It runs on our own server (the Edge
 * Function), makes NO external/network call, and costs nothing per page — a
 * stronger privacy posture than sending the raw PDF (with full PII) to a
 * third-party OCR API.
 *
 * We reconstruct each page's VISUAL LINES from pdf.js positional text items
 * (group by baseline y, order by x). This recovers the "Parameter Value Unit
 * Range" row layout of a lab table far better than a naive linear text merge —
 * which is what the downstream regex extractor (lib/pipeline/extract.ts) needs.
 * If the positional path fails for any reason we fall back to unpdf's merged
 * text, and on total failure return an empty shape (never throw).
 */
import { extractText, getDocumentProxy } from "unpdf";

export interface ExtractedPdf {
  rawText: string;
  pageCount: number;
  perPageText: string[];
}

const EMPTY: ExtractedPdf = { rawText: "", pageCount: 0, perPageText: [] };

interface TextItem {
  str?: string;
  transform?: number[];
}

/** Reconstruct visual lines from positioned text items (group by y, sort by x). */
function linesFromItems(items: TextItem[]): string {
  // Bucket items by rounded baseline y; within a bucket, order left→right by x.
  const buckets = new Map<number, Array<[number, string]>>();
  for (const it of items) {
    const s = it.str;
    if (!s || !s.trim() || !it.transform) continue;
    const y = Math.round(it.transform[5]);
    const x = it.transform[4] ?? 0;
    // Merge near-equal baselines (±2px) into the closest existing bucket.
    let key = y;
    if (!buckets.has(key)) {
      if (buckets.has(y + 1)) key = y + 1;
      else if (buckets.has(y - 1)) key = y - 1;
      else if (buckets.has(y + 2)) key = y + 2;
      else if (buckets.has(y - 2)) key = y - 2;
    }
    const arr = buckets.get(key) ?? [];
    arr.push([x, s]);
    buckets.set(key, arr);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[0] - a[0]) // top of page first (larger y)
    .map(([, arr]) =>
      arr
        .sort((a, b) => a[0] - b[0])
        .map((i) => i[1])
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join("\n");
}

/**
 * Extract text from a PDF's bytes. Returns positionally-reconstructed rawText,
 * the page count, and per-page text. On ANY failure returns the empty shape —
 * it never throws.
 */
export async function extractPdfText(bytes: Uint8Array): Promise<ExtractedPdf> {
  if (!bytes || bytes.length === 0) return { ...EMPTY };
  try {
    const pdf = await getDocumentProxy(bytes);
    const pageCount = typeof pdf.numPages === "number" ? pdf.numPages : 0;
    const perPageText: string[] = [];
    for (let i = 1; i <= pageCount; i++) {
      try {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        perPageText.push(linesFromItems((tc.items ?? []) as TextItem[]));
      } catch {
        perPageText.push("");
      }
    }
    let rawText = perPageText.join("\n").trim();

    // Fallback: if positional reconstruction produced nothing, use unpdf's merge.
    if (!rawText) {
      const merged = await extractText(pdf, { mergePages: false });
      const arr: string[] = Array.isArray(merged.text)
        ? merged.text.map((t) => String(t ?? ""))
        : [String(merged.text ?? "")];
      perPageText.length = 0;
      perPageText.push(...arr);
      rawText = arr.join("\n").trim();
      return {
        rawText,
        pageCount: pageCount || arr.length,
        perPageText,
      };
    }

    return { rawText, pageCount: pageCount || perPageText.length, perPageText };
  } catch {
    return { ...EMPTY };
  }
}
