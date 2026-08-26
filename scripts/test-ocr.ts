/**
 * scripts/test-ocr.ts — run one PDF through the NEW local text extractor.
 *
 * Day 9: Google Document AI is gone. PDF text is now extracted locally (unpdf,
 * positional line reconstruction) inside the Supabase Edge Function — no OCR
 * API, no cost. This script exercises that same local path against a real PDF
 * so you can eyeball extraction quality without deploying.
 *
 *   tsx scripts/test-ocr.ts fixtures/samples/sample-report.pdf
 */
import { readFileSync } from "node:fs";
import { extractPdfText } from "../supabase/functions/_shared/pdf-text";
import {
  extractReportDate,
  extractLabName,
} from "../supabase/functions/_shared/report-meta";
import { extractCandidateRows } from "../lib/pipeline/extract";

async function main() {
  const path = process.argv[2];
  if (!path) {
    console.error("usage: tsx scripts/test-ocr.ts <pdf>");
    process.exit(1);
  }
  const bytes = new Uint8Array(readFileSync(path));
  const t0 = Date.now();
  const extracted = await extractPdfText(bytes);
  const ms = Date.now() - t0;

  console.log(`pages: ${extracted.pageCount}  (${ms}ms)`);
  console.log(`report_date: ${extractReportDate(extracted.rawText) ?? "(none found)"}`);
  console.log(`lab_name:    ${extractLabName(extracted.rawText) ?? "(none found)"}`);
  console.log("\n--- first 800 chars of extracted text ---");
  console.log(extracted.rawText.slice(0, 800));

  const rows = extractCandidateRows({
    rawText: extracted.rawText,
    pages: [],
    avgConfidence: 1,
  });
  console.log(`\n--- ${rows.length} candidate rows ---`);
  for (const r of rows.slice(0, 40)) {
    console.log(
      `  ${r.rawName} = ${r.rawValue} ${r.unit ?? ""}  [range ${r.printedRangeLow ?? "?"}-${r.printedRangeHigh ?? "?"}]`,
    );
  }
}

main();
