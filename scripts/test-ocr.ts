/**
 * scripts/test-ocr.ts — manual Document AI smoke test (NOT part of the suite).
 *
 * Runs one local PDF/image through the real Form Parser processor and prints
 * the extracted form fields + tables so you can confirm the processor works
 * before running the full pipeline. Never prints raw health values beyond what
 * you are inspecting locally.
 *
 *   tsx scripts/test-ocr.ts /path/to/sample-report.pdf
 */
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { loadDevVars } from "./_env";
import { runOcr } from "../lib/pipeline/ocr";

loadDevVars();

function mimeFor(path: string): string {
  const ext = extname(path).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  throw new Error(`Unsupported file type: ${ext}`);
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: tsx scripts/test-ocr.ts <path-to-report.pdf>");
    process.exit(1);
  }

  const fileBuffer = readFileSync(filePath);
  const mimeType = mimeFor(filePath);
  console.log(`Sending ${filePath} (${fileBuffer.length} bytes, ${mimeType})…`);

  const result = await runOcr({
    fileBuffer,
    mimeType,
    reportId: "test-ocr-script",
  });

  console.log(`\navgConfidence: ${result.avgConfidence.toFixed(3)}`);
  console.log(`pages: ${result.pages.length}`);
  console.log(`rawText length: ${result.rawText.length}`);

  for (const page of result.pages) {
    console.log(`\n=== Page ${page.pageNumber} ===`);
    console.log(`Form fields (${page.formFields.length}):`);
    for (const f of page.formFields) {
      console.log(`  • ${f.name} = ${f.value}  [conf ${f.confidence.toFixed(2)}]`);
    }
    console.log(`Tables (${page.tables.length}):`);
    page.tables.forEach((t, ti) => {
      console.log(`  Table ${ti}: headers=[${t.headers.join(" | ")}]`);
      t.rows.slice(0, 20).forEach((r) => console.log(`    row: [${r.join(" | ")}]`));
    });
  }
}

main().catch((err) => {
  console.error("OCR test failed:", (err as Error).message);
  process.exit(1);
});
