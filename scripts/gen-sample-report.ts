/**
 * scripts/gen-sample-report.ts — generate a realistic sample lab-report PDF
 * (via puppeteer) for local OCR / end-to-end testing. NOT shipped; the output
 * is written to fixtures/samples/ (gitignored). Contains only fictional data.
 *
 *   tsx scripts/gen-sample-report.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import puppeteer from "puppeteer";
import { REPO_ROOT } from "./_env";

const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { font-family: Arial, sans-serif; padding: 40px; color: #111; }
  h1 { font-size: 20px; } .lab { color:#555; font-size:12px; }
  table { border-collapse: collapse; width: 100%; margin-top: 20px; font-size: 13px; }
  th, td { border: 1px solid #999; padding: 6px 10px; text-align: left; }
  th { background: #eee; }
</style></head><body>
  <h1>SUNRISE DIAGNOSTICS — Comprehensive Health Panel</h1>
  <div class="lab">Patient: [redacted sample] &nbsp; Age/Sex: 34 / Male &nbsp; Report Date: 12 Aug 2026</div>
  <table>
    <thead><tr><th>Test</th><th>Result</th><th>Unit</th><th>Reference Range</th></tr></thead>
    <tbody>
      <tr><td>Hemoglobin</td><td>14.2</td><td>g/dL</td><td>13.0 - 17.0</td></tr>
      <tr><td>Total Cholesterol</td><td>185</td><td>mg/dL</td><td>0 - 200</td></tr>
      <tr><td>LDL Cholesterol</td><td>148</td><td>mg/dL</td><td>0 - 130</td></tr>
      <tr><td>HDL Cholesterol</td><td>52</td><td>mg/dL</td><td>40 - 60</td></tr>
      <tr><td>Triglycerides</td><td>142</td><td>mg/dL</td><td>0 - 150</td></tr>
      <tr><td>TSH</td><td>3.2</td><td>uIU/mL</td><td>0.27 - 4.20</td></tr>
      <tr><td>Vitamin D (25-OH)</td><td>18</td><td>ng/mL</td><td>30 - 100</td></tr>
      <tr><td>Vitamin B12</td><td>210</td><td>pg/mL</td><td>200 - 900</td></tr>
      <tr><td>Fasting Glucose</td><td>94</td><td>mg/dL</td><td>70 - 99</td></tr>
      <tr><td>HbA1c</td><td>5.4</td><td>%</td><td>4.0 - 5.7</td></tr>
      <tr><td>Creatinine</td><td>0.9</td><td>mg/dL</td><td>0.7 - 1.2</td></tr>
    </tbody>
  </table>
</body></html>`;

async function main() {
  const outDir = join(REPO_ROOT, "fixtures", "samples");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "sample-report.pdf");

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(HTML, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ format: "A4", printBackground: true });
    writeFileSync(outPath, pdf);
    console.log(`Wrote ${outPath} (${pdf.length} bytes)`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
