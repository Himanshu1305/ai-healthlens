/**
 * scripts/extraction2-repro.ts — EXTRACTION2 Phase 0.4/0.5. Run every fixture
 * through the CURRENT regex parser (Layer 4) and print what it produces — the
 * "before state". Documents the two TATA 1mg bugs and which regression fixtures
 * the new structured path must clear.
 *
 *   npx tsx scripts/extraction2-repro.ts
 */
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { FIXTURES } from "@/tests/fixtures/extraction2-fixtures";
import type { OcrResult } from "@/lib/types";

for (const f of FIXTURES) {
  const ocr: OcrResult = { rawText: f.text, pages: [], avgConfidence: 1 };
  const rows = extractCandidateRows(ocr);
  console.log(`\n=== ${f.id} ===`);
  if (rows.length === 0) {
    console.log("  (no rows)");
    continue;
  }
  for (const r of rows) {
    console.log(
      `  name="${r.rawName}" value="${r.rawValue}" unit="${r.unit}" ` +
        `low=${r.printedRangeLow} high=${r.printedRangeHigh} ` +
        `refText="${(r.printedRangeText || "").slice(0, 40)}"`,
    );
  }
}
