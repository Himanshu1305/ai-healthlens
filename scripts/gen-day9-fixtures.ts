/**
 * scripts/gen-day9-fixtures.ts — generate Day-9 PDF test fixtures (via puppeteer)
 * for the local PDF-text-extraction tests. NOT shipped; output is written to
 * fixtures/samples/ (gitignored). Contains only fictional data.
 *
 *   tsx scripts/gen-day9-fixtures.ts
 *
 * Produces:
 *   fixtures/samples/day9-40page.pdf     — 40 pages (page-count / no-crash test)
 *   fixtures/samples/day9-devanagari.pdf — Devanagari text (non-ASCII preserved)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import puppeteer from "puppeteer";
import { REPO_ROOT } from "./_env";

function fortyPageHtml(): string {
  const pages: string[] = [];
  for (let i = 1; i <= 40; i++) {
    pages.push(
      `<div style="page-break-after: always; padding: 40px; font-family: Arial;">
        <h1>Page ${i} of 40</h1>
        <p>Hemoglobin ${13 + (i % 4)}.${i % 10} g/dL 13.0 - 17.0</p>
      </div>`,
    );
  }
  return `<!doctype html><html><head><meta charset="utf-8"></head><body>${pages.join(
    "",
  )}</body></html>`;
}

const DEVANAGARI_HTML = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="font-family: 'Noto Sans Devanagari', Arial, sans-serif; padding: 40px;">
  <h1>सनराइज़ डायग्नोस्टिक्स — रक्त परीक्षण रिपोर्ट</h1>
  <p>रोगी का नाम: रमेश कुमार &nbsp; आयु/लिंग: 45 / पुरुष</p>
  <p>नमूना लिया गया: 10-Oct-2024</p>
  <p>हीमोग्लोबिन 15.1 g/dL 13.0 - 17.0</p>
</body></html>`;

async function main() {
  const outDir = join(REPO_ROOT, "fixtures", "samples");
  mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch();
  try {
    const targets: Array<{ name: string; html: string }> = [
      { name: "day9-40page.pdf", html: fortyPageHtml() },
      { name: "day9-devanagari.pdf", html: DEVANAGARI_HTML },
    ];
    for (const { name, html } of targets) {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "load" });
      const pdf = await page.pdf({ format: "A4", printBackground: true });
      writeFileSync(join(outDir, name), pdf);
      await page.close();
      console.log(`wrote ${name}`);
    }
  } finally {
    await browser.close();
  }
}

main();
