/**
 * scripts/gen-synthetic-report-image.mjs — render a SYNTHETIC lab-report image
 * for exercising the camera / Gemini-vision path in dev.
 *
 * SYNTHETIC ONLY: a made-up lab, a made-up patient, made-up values. Never a real
 * patient's report and never a real lab's branding. The vision path is always
 * MOCKED in automated tests; this fixture is for local/dev proof and demos.
 *
 *   node scripts/gen-synthetic-report-image.mjs
 * → tests/fixtures/synthetic-lab-report.png
 */
import puppeteer from "puppeteer";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "tests/fixtures/synthetic-lab-report.png");

const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { font-family: Arial, sans-serif; color: #111; margin: 0; padding: 28px; width: 720px; }
  .lab { font-size: 22px; font-weight: 800; letter-spacing: .5px; }
  .tag { color: #b45309; font-size: 11px; font-weight: 700; }
  .meta { margin: 10px 0 4px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
  th, td { border-bottom: 1px solid #ccc; padding: 7px 8px; text-align: left; }
  th { background: #f3f3f3; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
  td.n { text-align: right; font-variant-numeric: tabular-nums; }
</style></head><body>
  <div class="lab">SUNRISE DIAGNOSTICS</div>
  <div class="tag">SYNTHETIC SAMPLE — NOT A REAL LAB OR PATIENT</div>
  <div class="meta"><b>Patient Name:</b> Test Patient &nbsp;&nbsp; <b>Age/Sex:</b> 44 Y / M</div>
  <div class="meta"><b>Referring Doctor:</b> Dr Example &nbsp;&nbsp; <b>Sample Drawn:</b> 10-Oct-2024</div>
  <table>
    <thead><tr><th>Test</th><th>Result</th><th>Unit</th><th>Reference Range</th></tr></thead>
    <tbody>
      <tr><td>Hemoglobin</td><td class="n">13.5</td><td>g/dL</td><td>13.0 - 17.0</td></tr>
      <tr><td>Total Leucocyte Count</td><td class="n">7200</td><td>/cumm</td><td>4000 - 11000</td></tr>
      <tr><td>Platelet Count</td><td class="n">2.1</td><td>Lakhs/cumm</td><td>1.5 - 4.1</td></tr>
      <tr><td>Fasting Glucose</td><td class="n">92</td><td>mg/dL</td><td>70 - 100</td></tr>
      <tr><td>HbA1c</td><td class="n">5.4</td><td>%</td><td>4.0 - 5.7</td></tr>
      <tr><td>LDL Cholesterol</td><td class="n">148</td><td>mg/dL</td><td>0 - 130</td></tr>
      <tr><td>Creatinine - Serum</td><td class="n">0.9</td><td>mg/dL</td><td>0.7 - 1.3</td></tr>
      <tr><td>TSH</td><td class="n">2.3</td><td>uIU/mL</td><td>0.4 - 4.0</td></tr>
    </tbody>
  </table>
</body></html>`;

const browser = await puppeteer.launch({ headless: "new" });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 776, height: 700, deviceScaleFactor: 2 });
  await page.setContent(HTML, { waitUntil: "networkidle0" });
  await page.screenshot({ path: OUT, fullPage: true });
  console.log(`✅ wrote ${OUT}`);
} finally {
  await browser.close();
}
