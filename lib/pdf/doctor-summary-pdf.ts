/**
 * lib/pdf/doctor-summary-pdf.ts — render the doctor-visit summary to a PDF
 * ENTIRELY IN-RUNTIME with pdf-lib (Redesign Phase 6).
 *
 * WHY THIS REPLACES THE BROWSER-RENDERING PATH. The doctor PDF was broken in
 * production: it depended on Cloudflare Browser Rendering (CF_ACCOUNT_ID +
 * BROWSER_RENDERING_TOKEN), which was never configured, so every request returned
 * `pdf_service_unconfigured` and the button showed "We couldn't make the PDF just
 * now" — exactly the founder's report. Reproduced deterministically. A previous
 * session claimed it worked; it depended on an external service that could be
 * silently unconfigured. This generator has NO external dependency and NO browser,
 * so the PDF works regardless of secrets — proven locally by a real %PDF- output.
 *
 * Print-safe: A4, Helvetica (a standard font, always available), status is a
 * colour + a marker + a WORD (greyscale-legible — the word always carries the
 * meaning), red only for a genuine critical value (S5), the same S-6 disclaimer.
 */
import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { brand } from "@/lib/brand";
import {
  statusWord,
  changeClassLabel,
  formatAgeBand,
  titleCase,
  EN_PDF_LABELS,
  type DoctorPdfLabels,
  type DoctorSummaryData,
} from "@/lib/pdf/doctor-summary";
import { NOTO_DEVANAGARI } from "@/lib/pdf/devanagari-font";

/**
 * NIGHT5 Task 4 / AUDIT — @pdf-lib/fontkit's complex-script (Indic) shaper uses
 * async generators and needs a `regeneratorRuntime` global. This is loaded LAZILY
 * and DEFENSIVELY, ONLY on the Devanagari path — so the English PDF (the common
 * case) never depends on the shim, and a missing/broken regenerator-runtime can
 * never break English PDF generation. Returns true when the shaper is usable.
 */
let regeneratorReady: boolean | null = null;
async function ensureDevanagariShaper(): Promise<boolean> {
  if (regeneratorReady !== null) return regeneratorReady;
  try {
    await import("regenerator-runtime/runtime.js");
    regeneratorReady = true;
  } catch (err) {
    console.error(`[doctor-summary] Devanagari shaper unavailable (regenerator-runtime): ${String(err)}`);
    regeneratorReady = false;
  }
  return regeneratorReady;
}
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import { valueBandScale } from "@/lib/results/value-band-scale";
import { BORDERLINE_CONTEXT, isBorderline } from "@/lib/results/borderline";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MX = 48;
const MY = 54;
const CONTENT_W = PAGE_W - 2 * MX;

const INK = rgb(0.11, 0.17, 0.23);
const GREY = rgb(0.36, 0.4, 0.45);
const HAIRLINE = rgb(0.91, 0.88, 0.84);
const BRAND = rgb(0.12, 0.42, 0.29);
const RED = rgb(0.73, 0.11, 0.11);
const AMBER = rgb(0.71, 0.33, 0.04);
const GREEN = rgb(0.18, 0.49, 0.32);

const DISCLAIMER = `${brand.name} helps you understand your lab results and prepare questions for your doctor. It is informational only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified clinician. If you think you may have a medical emergency, contact your doctor or local emergency services.`;

/** Everything drawn must be encodable by Helvetica (WinAnsi): map the common lab
 * glyphs to ASCII and drop anything else, so drawing never throws. */
function safe(s: unknown): string {
  return String(s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[µμ]/g, "u") // micro / mu → u
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E]/g, "");
}

/** NIGHT5 Task 4 — the Hindi sanitiser: keep Devanagari (U+0900–097F) + joiners and
 * the Rupee sign (the embedded Noto Sans Devanagari covers Latin + Devanagari), map
 * only the glyphs Noto lacks. Used when the PDF renders in a Devanagari locale. */
function safeDevanagari(s: unknown): string {
  return String(s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[µμ]/g, "u")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/×/g, "x")
    // keep ASCII, Latin-1, the Devanagari block, ZWNJ/ZWJ, en/em dashes, bullet, ₹
    .replace(/[^\x20-\x7E -ÿऀ-ॿ‌‍–—•₹]/g, "");
}

/**
 * NIGHT6 Task 3 — Telugu / Tamil / Kannada. Their Noto fonts carry the script's
 * glyphs + OpenType layout tables but NO Latin letters (unlike Noto Sans
 * Devanagari), while parameter names, values, units and ranges stay English. So
 * these locales render MIXED: each run of script characters draws in the embedded
 * Noto font (shaped by fontkit's Indic shaper — same regenerator shim as Hindi),
 * every other run in Helvetica. Fonts are dynamic-imported only when requested.
 */
const INDIC_SCRIPTS: Record<string, { range: string; load: () => Promise<Uint8Array> }> = {
  te: { range: "\\u0C00-\\u0C7F", load: async () => (await import("@/lib/pdf/telugu-font")).NOTO_TELUGU },
  ta: { range: "\\u0B80-\\u0BFF", load: async () => (await import("@/lib/pdf/tamil-font")).NOTO_TAMIL },
  kn: { range: "\\u0C80-\\u0CFF", load: async () => (await import("@/lib/pdf/kannada-font")).NOTO_KANNADA },
};

/**
 * NIGHT6 Task 3 — @pdf-lib/fontkit 1.1.1 throws `Cannot read properties of null
 * (reading 'xCoordinate')` when a MarkBase/MarkLig/MarkMark lookup hits a NULL
 * anchor — legal OpenType meaning "this mark class does not attach here". Every
 * Noto Sans Telugu build has such anchors (46 of 311 te.json strings crashed), so
 * the Telugu PDF threw. This fontkit wrapper (pdf-lib only needs `create`) patches
 * the GPOS processor's `applyAnchor` ONCE to skip a NULL anchor, per the spec.
 * It changes behaviour only where fontkit would otherwise throw. Used only on the
 * te/ta/kn path; the English and Hindi paths register plain fontkit as before.
 */
type FontkitLike = Parameters<PDFDocument["registerFontkit"]>[0];
let anchorGuardInstalled = false;
const nullAnchorSafeFontkit: FontkitLike = {
  create(buffer: Uint8Array, postscriptName?: string) {
    const font = fontkit.create(buffer, postscriptName);
    if (!anchorGuardInstalled) {
      const gpos = (font as unknown as { _layoutEngine?: { engine?: { GPOSProcessor?: object | null } } })
        ._layoutEngine?.engine?.GPOSProcessor;
      const proto = gpos ? (Object.getPrototypeOf(gpos) as Record<string, unknown>) : null;
      const original = proto?.applyAnchor as ((...args: unknown[]) => unknown) | undefined;
      if (proto && original) {
        proto.applyAnchor = function (this: unknown, markRecord: unknown, baseAnchor: unknown, ...rest: unknown[]) {
          const mark = markRecord as { markAnchor?: unknown } | null;
          if (!baseAnchor || !mark || !mark.markAnchor) return; // NULL anchor → no attachment
          return original.call(this, markRecord, baseAnchor, ...rest);
        };
        anchorGuardInstalled = true;
      }
    }
    return font;
  },
};

/** The script font + a single-character test for "draw this in the script font". */
interface MixedScript {
  font: PDFFont;
  re: RegExp;
}

/** NIGHT6 Task 3 — the mixed-script sanitiser: keep the script block + joiners + ₹
 * (drawn in Noto); map/strip everything else exactly like the Helvetica `safe`. */
function safeIndic(range: string): (s: unknown) => string {
  const strip = new RegExp(`[^\\x20-\\x7E${range}\\u200C\\u200D₹]`, "g");
  return (s: unknown) =>
    String(s ?? "")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, "-")
      .replace(/[µμ]/g, "u")
      .replace(/≤/g, "<=")
      .replace(/≥/g, ">=")
      .replace(/×/g, "x")
      .replace(strip, "");
}

/** Split text into script / non-script runs; spaces join the current run. */
function scriptRuns(text: string, re: RegExp): { text: string; script: boolean }[] {
  const out: { text: string; script: boolean }[] = [];
  for (const ch of text) {
    const script = re.test(ch);
    const last = out[out.length - 1];
    if (last && (ch === " " || last.script === script)) last.text += ch;
    else out.push({ text: ch, script });
  }
  return out;
}

/** Width of `text` — per run when a mixed script font is active. */
function widthOf(text: string, font: PDFFont, size: number, mixed?: MixedScript): number {
  if (!mixed) return font.widthOfTextAtSize(text, size);
  return scriptRuns(text, mixed.re).reduce(
    (w, r) => w + (r.script ? mixed.font : font).widthOfTextAtSize(r.text, size),
    0,
  );
}

function statusColor(flag: string): RGB {
  if (flag.startsWith("critical")) return RED;
  if (flag === "high" || flag === "low" || flag.startsWith("borderline")) return AMBER;
  if (flag === "normal") return GREEN;
  return GREY;
}

/**
 * Draw the brand mark (public/logo.svg) as pure pdf-lib vectors — no image
 * embed, no I/O — so it works in-runtime with no dependencies (B1: paths as
 * supplied, only scaled/positioned). Drawn in BRAND green, which is dark enough
 * to stay legible in greyscale. `yTop` is the top edge; the mark is an
 * identifier sized to the header text, never a banner (6.2).
 */
function drawMark(page: PDFPage, x: number, yTop: number, size: number, color: RGB) {
  const s = size / 200; // the mark is authored in a 200×200 box
  const P = (dx: number, dy: number) => ({ x: x + dx * s, y: yTop - dy * s }); // flip y
  const stroke = 6 * s;
  const thin = Math.max(2 * s, 0.6);
  // Connecting polyline: 50,150 → 75,90 → 125,90 → 115,130.
  const poly: [number, number][] = [[50, 150], [75, 90], [125, 90], [115, 130]];
  for (let i = 0; i < poly.length - 1; i++) {
    page.drawLine({ start: P(...poly[i]), end: P(...poly[i + 1]), thickness: stroke, color });
  }
  // Arrow shaft 125,90 → 175,35 and a small arrowhead back toward 150,42 / 168,60.
  page.drawLine({ start: P(125, 90), end: P(175, 35), thickness: stroke, color });
  page.drawLine({ start: P(175, 35), end: P(150, 42), thickness: thin, color });
  page.drawLine({ start: P(175, 35), end: P(168, 60), thickness: thin, color });
  // Nodes (r=13) + scatter dots (r=11).
  const dots: [number, number, number][] = [
    [50, 150, 13], [75, 90, 13], [125, 90, 13], [115, 130, 13],
    [30, 100, 11], [50, 50, 11], [80, 25, 11], [118, 45, 11],
    [170, 105, 11], [150, 150, 11], [102, 180, 11],
  ];
  for (const [dx, dy, r] of dots) {
    const p = P(dx, dy);
    page.drawCircle({ x: p.x, y: p.y, size: r * s, color });
  }
}

interface Ctx {
  doc: PDFDocument;
  font: PDFFont;
  bold: PDFFont;
  page: PDFPage;
  y: number;
  /** NIGHT5 Task 4 — locale-aware text sanitiser (Helvetica-ASCII for English,
   *  Devanagari-preserving for Hindi). */
  sanitize: (s: unknown) => string;
  /** The user-facing labels for headings / status words / framing. */
  labels: DoctorPdfLabels;
  /** NIGHT6 Task 3 — set for te/ta/kn: script runs draw in this font. */
  mixed?: MixedScript;
}

type DrawOpts = { x: number; y: number; size: number; font: PDFFont; color: RGB };

/** Draw one line. Without a mixed script this is exactly `page.drawText` (English
 * and Hindi output unchanged); with one, each run draws in its own font. */
function drawStr(ctx: Ctx, text: string, opts: DrawOpts) {
  if (!ctx.mixed) {
    ctx.page.drawText(text, opts);
    return;
  }
  let x = opts.x;
  for (const r of scriptRuns(text, ctx.mixed.re)) {
    const font = r.script ? ctx.mixed.font : opts.font;
    ctx.page.drawText(r.text, { ...opts, x, font });
    x += font.widthOfTextAtSize(r.text, opts.size);
  }
}

function addPage(ctx: Ctx) {
  ctx.page = ctx.doc.addPage([PAGE_W, PAGE_H]);
  ctx.y = PAGE_H - MY;
}

function ensure(ctx: Ctx, h: number) {
  if (ctx.y - h < MY) addPage(ctx);
}

function wrap(
  text: string,
  font: PDFFont,
  size: number,
  width: number,
  sanitize: (s: unknown) => string = safe,
  mixed?: MixedScript,
): string[] {
  const words = sanitize(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? `${cur} ${w}` : w;
    if (widthOf(trial, font, size, mixed) > width && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = trial;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

function paragraph(
  ctx: Ctx,
  text: string,
  opts: { size?: number; font?: PDFFont; color?: RGB; indent?: number; gap?: number } = {},
) {
  const size = opts.size ?? 9.5;
  const font = opts.font ?? ctx.font;
  const color = opts.color ?? INK;
  const indent = opts.indent ?? 0;
  const lh = size * 1.35;
  for (const line of wrap(text, font, size, CONTENT_W - indent, ctx.sanitize, ctx.mixed)) {
    ensure(ctx, lh);
    drawStr(ctx, line, { x: MX + indent, y: ctx.y - size, size, font, color });
    ctx.y -= lh;
  }
  ctx.y -= opts.gap ?? 0;
}

function heading(ctx: Ctx, text: string) {
  ctx.y -= 8;
  ensure(ctx, 20);
  drawStr(ctx, ctx.sanitize(text), { x: MX, y: ctx.y - 12, size: 12.5, font: ctx.bold, color: INK });
  ctx.y -= 18;
}

interface Col {
  header: string;
  width: number;
}
type Cell = string | { statusFlag: string };

function table(ctx: Ctx, cols: Col[], rows: Cell[][]) {
  const size = 8.5;
  const pad = 4;
  const lh = size * 1.3;

  const drawHeader = () => {
    ensure(ctx, lh + 6);
    let x = MX;
    for (const c of cols) {
      // Devanagari has no upper/lower case; upper-casing only the English headers.
      const header = ctx.labels.lang === "en" ? ctx.sanitize(c.header).toUpperCase() : ctx.sanitize(c.header);
      drawStr(ctx, header, {
        x: x + pad,
        y: ctx.y - size,
        size: 7.5,
        font: ctx.bold,
        color: GREY,
      });
      x += c.width;
    }
    ctx.y -= lh;
    ctx.page.drawLine({
      start: { x: MX, y: ctx.y + 2 },
      end: { x: MX + CONTENT_W, y: ctx.y + 2 },
      thickness: 0.5,
      color: HAIRLINE,
    });
    ctx.y -= 3;
  };

  drawHeader();

  for (const row of rows) {
    // Compute row height (max wrapped lines across text cells).
    let maxLines = 1;
    row.forEach((cell, i) => {
      if (typeof cell === "string") {
        maxLines = Math.max(maxLines, wrap(cell, ctx.font, size, cols[i].width - 2 * pad, ctx.sanitize, ctx.mixed).length);
      }
    });
    const rowH = maxLines * lh + 4;
    if (ctx.y - rowH < MY) {
      addPage(ctx);
      drawHeader();
    }
    const rowTop = ctx.y;
    let x = MX;
    row.forEach((cell, i) => {
      if (typeof cell === "string") {
        const lines = wrap(cell, ctx.font, size, cols[i].width - 2 * pad, ctx.sanitize, ctx.mixed);
        lines.forEach((line, li) => {
          drawStr(ctx, line, {
            x: x + pad,
            y: rowTop - size - li * lh,
            size,
            font: ctx.font,
            color: INK,
          });
        });
      } else {
        // Status cell: a colour marker (icon) + the WORD (greyscale-legible).
        const color = statusColor(cell.statusFlag);
        const cy = rowTop - size + 2.5;
        ctx.page.drawCircle({ x: x + pad + 2.5, y: cy, size: 2.5, color });
        drawStr(ctx, ctx.sanitize(statusWord(cell.statusFlag, ctx.labels)), {
          x: x + pad + 9,
          y: rowTop - size,
          size,
          font: ctx.font,
          color,
        });
      }
      x += cols[i].width;
    });
    ctx.y = rowTop - rowH;
    ctx.page.drawLine({
      start: { x: MX, y: ctx.y + 2 },
      end: { x: MX + CONTENT_W, y: ctx.y + 2 },
      thickness: 0.4,
      color: HAIRLINE,
    });
  }
  ctx.y -= 4;
}

/** NIGHT1B task-12 — "prev 6.7 (4-5.6) · prev 7.1 (4-5.6)" for up to 3 priors. */
function priorLines(p: { priorReadings?: { value: number; refLow: number | null; refHigh: number | null }[] }): string {
  const priors = p.priorReadings ?? [];
  if (priors.length === 0) return "";
  return priors
    .map((r) => {
      const range =
        r.refLow !== null && r.refHigh !== null
          ? ` (${r.refLow}-${r.refHigh})`
          : r.refHigh !== null
            ? ` (<${r.refHigh})`
            : r.refLow !== null
              ? ` (>${r.refLow})`
              : "";
      return `prev ${r.value}${range}`;
    })
    .join(" · ");
}

function rangeText(p: { refLow: number | null; refHigh: number | null; hasRange: boolean; unit: string }): string {
  // FIX-6 — a one-sided printed range renders as "<high" / ">low", never "—-high".
  if (p.hasRange && p.refLow === null && p.refHigh !== null) return `<${p.refHigh} ${p.unit}`.trim();
  if (p.hasRange && p.refHigh === null && p.refLow !== null) return `>${p.refLow} ${p.unit}`.trim();
  if (!p.hasRange || p.refLow === null || p.refHigh === null) return "No range printed";
  return `${p.refLow}-${p.refHigh} ${p.unit}`.trim();
}

/** Render the doctor-visit summary PDF. Pure (no I/O, no network).
 *
 * NIGHT5 Task 4 — when `labels.lang` is a Devanagari locale (hi), the section
 * headings / flag words / triage / framing render in Hindi using an embedded Noto
 * Sans Devanagari font (fontkit shapes conjuncts + matras). Parameter names,
 * values, units and ranges stay in the lab's own English form. Default labels →
 * English + Helvetica, byte-identical to before. */
export async function renderDoctorSummaryPdf(
  data: DoctorSummaryData,
  labels: DoctorPdfLabels = EN_PDF_LABELS,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  // AUDIT — Devanagari needs the fontkit Indic shaper (regenerator-runtime), loaded
  // lazily + defensively. If it is unavailable, DEGRADE GRACEFULLY to the English
  // labels + Helvetica rather than crash — English PDFs never touch this path.
  let isDevanagari = labels.lang === "hi";
  // NIGHT6 Task 3 — te/ta/kn: the same shaper, mixed with Helvetica for Latin runs.
  let indic: (typeof INDIC_SCRIPTS)[string] | undefined = INDIC_SCRIPTS[labels.lang];
  let L = labels;
  if ((isDevanagari || indic) && !(await ensureDevanagariShaper())) {
    isDevanagari = false;
    indic = undefined;
    L = EN_PDF_LABELS;
  }
  let font: PDFFont;
  let bold: PDFFont;
  let mixed: MixedScript | undefined;
  if (indic) {
    doc.registerFontkit(nullAnchorSafeFontkit);
    font = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
    mixed = {
      font: await doc.embedFont(await indic.load(), { subset: true }),
      re: new RegExp(`[${indic.range}\\u200C\\u200D₹]`),
    };
  } else if (isDevanagari) {
    doc.registerFontkit(fontkit);
    // The subset ships Regular only; Hindi bold reuses Regular (still legible) so
    // the document never mixes a Latin bold with Devanagari body text.
    font = await doc.embedFont(NOTO_DEVANAGARI, { subset: true });
    bold = font;
  } else {
    font = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  }
  const sanitize = indic ? safeIndic(indic.range) : isDevanagari ? safeDevanagari : safe;
  const ctx: Ctx = { doc, font, bold, page: doc.addPage([PAGE_W, PAGE_H]), y: PAGE_H - MY, sanitize, labels: L };
  if (mixed) ctx.mixed = mixed;

  // Header — the mark on the left, then the wordmark. The mark sits within the
  // existing header line, so it consumes no clinical vertical space.
  drawMark(ctx.page, MX, ctx.y, 18, BRAND);
  drawStr(ctx, sanitize(brand.name), { x: MX + 24, y: ctx.y - 16, size: 16, font: bold, color: BRAND });
  ctx.y -= 22;
  const whose = data.patientName || data.personName;
  // Finding 4: this sheet is not a summary of a visit that happened — it is what
  // you take INTO one. Named "For your doctor", consistent with the tab/button.
  drawStr(ctx, sanitize(`${L.forYourDoctor}${whose ? ` — ${whose}` : ""}`), {
    x: MX,
    y: ctx.y - 10,
    size: 10,
    font,
    color: INK,
  });
  ctx.y -= 15;
  const meta = [
    data.reportDate ? `Report date: ${data.reportDate}` : `Uploaded: ${data.uploadDate} (report printed no date)`,
    data.labName ? `Lab: ${data.labName}` : "",
    data.patientName ? `Patient: ${data.patientName}` : "",
    // FIX-2 — age band + sex (stored on the report; age is a privacy-safe band).
    data.patientAge ? `Age: ${formatAgeBand(data.patientAge)}` : "",
    data.patientSex ? `Sex: ${titleCase(data.patientSex)}` : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
  drawStr(ctx, sanitize(meta), { x: MX, y: ctx.y - 8, size: 8.5, font, color: GREY });
  ctx.y -= 12;
  ctx.page.drawLine({
    start: { x: MX, y: ctx.y },
    end: { x: MX + CONTENT_W, y: ctx.y },
    thickness: 1.5,
    color: BRAND,
  });
  ctx.y -= 6;

  // NIGHT1B task-12 — the two-part framing: Part 1 is the clinically significant
  // summary below; Part 2 ("All results") lists every parameter. State plainly that
  // this is a generated summary, to be read alongside the original report.
  paragraph(ctx, L.part1Framing, { size: 8.5, color: GREY, gap: 4 });

  // Part B (13.2) — the C4 tumour-marker banner, when the report has any marker.
  if (data.tumourBanner) {
    paragraph(ctx, data.tumourBanner, { size: 9, color: GREY, gap: 4 });
  }

  // Session 3 Task 4 — the calm triage line, at the top of the reading. In a
  // translated locale the route supplies the level-appropriate localised sentence
  // (L.triageText); English falls back to the builder's own text.
  const s = data.summary;
  const triageLine = L.triageText || s.triageText;
  if (triageLine) {
    paragraph(ctx, triageLine, { size: 9, color: GREY, gap: 4 });
  }

  // Section 0 — the reading of the report.
  if (s.hasContent) {
    heading(ctx, L.readingOfReport);
    if (s.partA.length > 0) {
      paragraph(ctx, L.whatStandsOut, { font: bold, size: 9.5 });
      for (const x of s.partA) paragraph(ctx, `-  ${x}`, { indent: 6 });
    }
    if (s.partB.length > 0) {
      paragraph(ctx, L.whatReadTogether, { font: bold, size: 9.5 });
      for (const b of s.partB) paragraph(ctx, `-  ${b.text}`, { indent: 6 });
    }
    if (s.partC.trim()) paragraph(ctx, s.partC);
  }

  // Section 1 — values worth discussing (flagged only).
  const flagged = data.params.filter(
    (p) =>
      p.flag === "low" ||
      p.flag === "high" ||
      p.flag.startsWith("borderline") ||
      p.flag.startsWith("critical"),
  );
  heading(ctx, L.valuesWorthDiscussing);
  if (flagged.length > 0) {
    table(
      ctx,
      [
        { header: L.colTest, width: 200 },
        { header: L.colYourValue, width: 90 },
        { header: L.colYourLabRange, width: 120 },
        { header: L.colStatus, width: 89 },
      ],
      flagged.map((p) => [
        // NIGHT1B task-3 — append the printed method to the test cell when present.
        [p.explanation ? `${p.name} — ${p.explanation}` : p.name, p.method ? `Method: ${p.method}` : ""]
          .filter(Boolean)
          .join("\n"),
        // NIGHT1B task-12 — current value, then up to 3 priors with the range as
        // printed then ("prev 6.7 (4-5.6)") so the comparison is honest.
        [`${p.valueDisplay ?? p.value} ${p.unit}`, priorLines(p)].filter(Boolean).join("\n"),
        rangeText(p),
        { statusFlag: p.flag },
      ]),
    );
    // FIX-1 — for a flagged multi-band parameter (HbA1c, cholesterol, vitamin D),
    // list every printed band and mark the one the patient's value falls in, so
    // the doctor sees the full context, not just the normal-band boundary.
    for (const p of flagged) {
      // Lab's own printed bands first; else the published scale (KDIGO/ADA) — task-13.
      const printed = parseDisplayBands(p.refText);
      let bands = printed;
      let active = bandIndexForValue(printed, p.value);
      if (printed.length < 2) {
        const scale = valueBandScale(p.name, p.value, p.enteredByHand ? p.unit : undefined);
        if (!scale || scale.activeIndex < 0) continue;
        bands = scale.bands;
        active = scale.activeIndex;
      }
      const line = bands
        .map((b, i) => `${b.label} ${b.text}${i === active ? " (your result)" : ""}`)
        .join("  ·  ");
      paragraph(ctx, `${p.name} bands: ${line}`, { size: 8.5, color: GREY, gap: 2 });
    }
    // Session 3 Task 5 — the borderline context note, once, when any flagged
    // value is borderline (calm, reassuring, reference-interval fact).
    if (flagged.some((p) => isBorderline(p.flag))) {
      paragraph(ctx, BORDERLINE_CONTEXT, { size: 8.5, color: GREY, gap: 2 });
    }
  } else {
    paragraph(ctx, L.allWithinRanges);
  }

  // Section 2 — changes since the previous report.
  if (data.changes.length > 0) {
    heading(ctx, L.whatChanged);
    table(
      ctx,
      [
        { header: L.colTest, width: 200 },
        { header: L.colPrevious, width: 100 },
        { header: L.colCurrent, width: 100 },
        { header: L.colDirection, width: 99 },
      ],
      data.changes.map((c) => [
        c.name,
        `${c.previous} ${c.unit}`,
        `${c.current} ${c.unit}`,
        c.direction === "up" ? L.dir_up : c.direction === "down" ? L.dir_down : L.dir_none,
      ]),
    );
  }

  // Session 1 Task 7, Section 1 — trend since last report (Task 4 classification).
  if (data.trends.length > 0) {
    heading(ctx, L.trendSinceLast);
    const since = data.previousReportDate ? ` since ${data.previousReportDate}` : "";
    for (const t of data.trends) {
      paragraph(
        ctx,
        `-  ${t.name}: ${t.valueDisplay ?? t.value} ${t.unit} — ${changeClassLabel(t.changeClass, L)}${since}`,
        { indent: 6 },
      );
    }
  }

  // Section 3 — questions.
  if (data.questionGroups.length > 0) {
    heading(ctx, L.questions);
    for (const g of data.questionGroups) {
      paragraph(ctx, g.title, { font: bold, size: 9.5 });
      g.questions.forEach((q, i) => paragraph(ctx, `${i + 1}.  ${q}`, { indent: 6 }));
    }
  }

  // Session 4 Task 6 — the progress narrative (3+ reports).
  if (data.progress && data.progress.hasContent) {
    const pr = data.progress;
    heading(ctx, L.progress);
    const pg = (label: string, items: { trendSentence: string }[]) => {
      if (items.length === 0) return;
      paragraph(ctx, label, { font: bold, size: 9.5 });
      for (const i of items) paragraph(ctx, `-  ${i.trendSentence}`, { indent: 6 });
    };
    pg(L.progImproved, pr.improved);
    pg(L.progImproving, pr.improving);
    pg(L.progNeedsAttention, pr.needsAttention);
    pg(L.progStable, pr.stable);
  }

  // Session 4 Task 4/5 — per-parameter care notes (factors, timing, family).
  const careSection = (title: string, notes: Array<{ name: string; note: string }>) => {
    if (notes.length === 0) return;
    heading(ctx, title);
    for (const n of notes) paragraph(ctx, `-  ${n.name}: ${n.note}`, { indent: 6 });
  };
  careSection(L.factorNotes, data.factorNotes);
  careSection(L.timeNotes, data.timeNotes);
  careSection(L.familyNotes, data.familyNotes);

  // Session 4 Task 3 — the appointment preparation guide (A–D).
  {
    const ag = data.appointmentGuide;
    heading(ctx, L.appointment);
    paragraph(ctx, L.whatToBring, { font: bold, size: 9.5 });
    for (const b of ag.whatToBring) paragraph(ctx, `-  ${b}`, { indent: 6 });
    paragraph(ctx, L.whatToTell, { font: bold, size: 9.5 });
    for (const b of ag.whatToTell) paragraph(ctx, `-  ${b}`, { indent: 6 });
    if (ag.questions.length > 0) {
      paragraph(ctx, L.yourQuestions, { font: bold, size: 9.5 });
      ag.questions.forEach((q, i) => paragraph(ctx, `${i + 1}.  ${q}`, { indent: 6 }));
    }
    paragraph(ctx, L.nextChecks, { font: bold, size: 9.5 });
    for (const b of ag.nextChecks) paragraph(ctx, `-  ${b}`, { indent: 6 });
  }

  // Session 1 Task 7, Section 3 — what this report cannot determine (Task 3).
  if (s.cannotDetermine.length > 0) {
    heading(ctx, L.cannotDetermine);
    for (const c of s.cannotDetermine) paragraph(ctx, `-  ${c}`, { indent: 6 });
  }

  // Section 3b — Lab comments (Task 9B): qualitative morphology findings, verbatim.
  // No status column — there is nothing numeric to compare against. The table helper
  // wraps long comments and paginates like any other section.
  if (data.labComments.length > 0) {
    heading(ctx, L.labComments);
    paragraph(ctx, L.labCommentsNote, { size: 9, color: GREY, gap: 4 });
    table(
      ctx,
      [
        { header: L.colTest, width: 150 },
        { header: L.colComment, width: 349 },
      ],
      data.labComments.map((c) => [sanitize(c.name), sanitize(c.text)]),
    );
  }

  // Section 4 — all results.
  heading(ctx, L.allResults);
  table(
    ctx,
    [
      { header: L.colTest, width: 170 },
      { header: L.colValue, width: 75 },
      { header: L.colUnit, width: 70 },
      { header: L.colRange, width: 105 },
      { header: L.colStatus, width: 79 },
    ],
    data.params.map((p) => [
      p.name,
      [p.valueDisplay ?? String(p.value), priorLines(p)].filter(Boolean).join("\n"),
      p.unit,
      rangeText(p),
      { statusFlag: p.flag },
    ]),
  );

  // Footer — disclaimer + generated date, on the current page.
  ctx.y -= 8;
  ensure(ctx, 40);
  ctx.page.drawLine({
    start: { x: MX, y: ctx.y },
    end: { x: MX + CONTENT_W, y: ctx.y },
    thickness: 0.5,
    color: HAIRLINE,
  });
  ctx.y -= 6;
  // Brand tagline (from lib/brand — single source), then the disclaimer, which
  // stays exactly as it was (6.3). The tagline is one compact line.
  paragraph(ctx, brand.tagline, { size: 8, font: bold, color: BRAND, gap: 2 });
  // Session 1 Task 7 — the required attribution line (readmyreport.com).
  paragraph(
    ctx,
    `This summary was generated by ${brand.name} (readmyreport.com). It is educational and not a clinical diagnosis.`,
    { size: 7.5, color: GREY },
  );
  paragraph(ctx, DISCLAIMER, { size: 7.5, color: GREY });
  paragraph(ctx, `The reference ranges shown come from your own lab report. Generated on ${data.generatedOn}.`, {
    size: 7.5,
    color: GREY,
  });

  return doc.save();
}
