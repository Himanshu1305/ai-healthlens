/**
 * lib/pdf/doctor-summary.ts — the doctor-visit summary document (pure HTML).
 *
 * This is the artefact a person carries into a consultation, so it must be
 * genuinely useful on paper. The generator is pure and self-contained (no I/O),
 * so it is fully unit-testable and the route stays thin.
 *
 * Print constraints (Session B, Phase 4.3):
 *  - status is COLOUR + ICON + WORD, never colour alone (greyscale printers)
 *  - system fonts only (Browser Rendering has no access to our webfonts)
 *  - A4 with sensible margins
 *  - table headers repeat across pages (thead display: table-header-group)
 *  - no background-dependent legibility (the word always carries the meaning)
 *
 * SAFETY: no diagnosis, no medication name, no dosage, no treatment protocol
 * (S-4). The footer carries the same disclaimer as the results page (S-6).
 */
import { brand } from "@/lib/brand";
import { TUMOUR_MARKER_BANNER } from "@/content/parameters/types";
import {
  buildReportSummary,
  type ReportSummary,
  type SynthParam,
} from "@/lib/results/synthesis";
import { classifyChange, type ChangeClass } from "@/lib/compare/summary";
import { buildAppointmentGuide, readTogetherNames, type AppointmentGuide } from "@/lib/results/appointment-guide";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import { valueBandScale } from "@/lib/results/value-band-scale";
import type { ProgressSummary } from "@/lib/results/progress";

export interface DoctorSummaryParam {
  name: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  hasRange: boolean;
  flag: string;
  /** One-line plain explanation (already validated banned-free); optional. */
  explanation?: string;
  /** FINAL task-2 — the value EXACTLY as printed ("<0.005", "Non-Reactive") when
   *  it differs from the bare number; the PDF prints this instead of `value`. */
  valueDisplay?: string;
  /** FIX-1 — the verbatim printed reference text, so the PDF can show the full
   *  named-band table for multi-band params (HbA1c, cholesterol, vitamin D). */
  refText?: string | null;
  /** NIGHT1B task-3 — the printed assay method, or null. Shown as a small note
   *  under the test name; never invented. */
  method?: string | null;
  /** Typed in by hand: published scales apply only in their own unit. */
  enteredByHand?: boolean;
  /** NIGHT1B task-12 — up to 3 PRIOR readings (most-recent-first), each with the
   *  reference range AS PRINTED THEN, so the comparison is honest across labs. */
  priorReadings?: PriorReading[];
}

export interface PriorReading {
  value: number;
  refLow: number | null;
  refHigh: number | null;
  unit?: string;
}

export interface DoctorSummaryChange {
  name: string;
  previous: number;
  current: number;
  unit: string;
  direction: "up" | "down" | "same";
}

export interface DoctorSummaryQuestionGroup {
  title: string;
  questions: string[];
}

/**
 * Session 1 Task 7 — the trend line for one parameter since the previous report,
 * carrying the Task 4 new/persistent/resolved/improved/worsened classification.
 */
export interface DoctorSummaryTrend {
  name: string;
  value: number;
  unit: string;
  valueDisplay?: string;
  changeClass: ChangeClass;
}

export interface DoctorSummaryData {
  /** The sample-drawn date parsed from the report, or null (→ upload date). */
  reportDate: string | null;
  /** The upload date, shown (clearly labelled) when reportDate is null. */
  uploadDate: string;
  labName: string | null;
  /** A family member's label, when the report is for one; else null. */
  personName: string | null;
  /**
   * The patient's name extracted FROM the report (Gemini vision / PDF text),
   * decrypted for display. A doctor needs to know whose summary this is. Null
   * when the report printed no readable name.
   */
  patientName: string | null;
  /**
   * FIX-2 — the patient's age BAND ("40-49") and sex, as extracted from the report
   * and already stored on `reports` (migration 0023). Age is deliberately a coarse
   * band, never the exact printed age: the privacy architecture (frozen pii-strip)
   * never stores exact age. Shown in the PDF header alongside name + date; null
   * when the report printed no demographics. See the FIX-2 diagnosis note below.
   */
  patientAge: string | null;
  patientSex: string | null;
  /** ALL parameters (Section 4). */
  params: DoctorSummaryParam[];
  /** Cross-report changes (Section 2); empty when there is no previous report. */
  changes: DoctorSummaryChange[];
  /**
   * Session 1 Task 7 — trend since the previous report with the Task 4
   * classification, for parameters that are flagged now or newly within range.
   * Empty when there is no previous report.
   */
  trends: DoctorSummaryTrend[];
  /** Session 1 Task 7 — the previous report's date, for the trend "since" line. */
  previousReportDate: string | null;
  /** Grouped, ordered questions (Section 3). */
  questionGroups: DoctorSummaryQuestionGroup[];
  /**
   * CONTENT_NIGHT Task 9B (Option B) — qualitative peripheral-smear / morphology
   * comments (e.g. RBCs "Normocytic Normochromic"), verbatim. Doctor-facing only.
   * Rendered as a plain list with NO status word, flag or ValueLine — there is
   * nothing numeric to compare against. Empty when the report has none.
   */
  labComments: Array<{ name: string; text: string }>;
  /** The date the document was generated (footer). */
  generatedOn: string;
  /**
   * The report-level summary (Phase 8.1) — the most useful thing to hand a
   * doctor. Deterministic (Part A/B/C, cited), same source as the results page.
   */
  summary: ReportSummary;
  /**
   * Part B (13.2) — the C4 tumour-marker banner, present when the report contains
   * any tumour marker, so the sheet a doctor receives carries the same calm,
   * conservative framing the results page does.
   */
  tumourBanner?: string;
  /** Session 4 Task 3 — the appointment preparation guide (A–D). */
  appointmentGuide: AppointmentGuide;
  /** Session 4 Task 4/5 — per-parameter "factors that can affect this test",
   * how-quickly-it-changes and family-context notes, for report parameters that
   * carry them. Empty arrays when none. */
  factorNotes: Array<{ name: string; note: string }>;
  timeNotes: Array<{ name: string; note: string }>;
  familyNotes: Array<{ name: string; note: string }>;
  /** Session 4 Task 6 — the progress narrative, present only with 3+ reports. */
  progress?: ProgressSummary;
}

const ESCALATION = "Worth discussing with your doctor.";

const DISCLAIMER = `${brand.name} helps you understand your lab results and prepare questions for your doctor. It is informational only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified clinician about your health. If you think you may have a medical emergency, contact your doctor or local emergency services.`;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isFlagged(flag: string): boolean {
  return (
    flag === "low" ||
    flag === "high" ||
    flag === "borderline_low" ||
    flag === "borderline_high" ||
    flag === "critical_low" ||
    flag === "critical_high"
  );
}

/** Human status WORD — never colour alone. Greyscale-safe. */
/**
 * NIGHT5 Task 4 — the doctor PDF's user-facing labels (section headings, flag
 * words, triage, framing). `lang` selects the embedded font in the pdf-lib
 * renderer. Parameter names, values, units and ranges are NEVER in here — they
 * stay in the lab's own (English) form regardless of language. English defaults
 * reproduce the previous hardcoded strings verbatim, so the English PDF is
 * byte-identical and every existing caller/test is unaffected.
 */
export type DoctorPdfLabels = { lang: string } & Record<string, string>;

export const EN_PDF_LABELS: DoctorPdfLabels = {
  lang: "en",
  readingOfReport: "Reading of your report",
  valuesWorthDiscussing: "Values worth discussing",
  whatChanged: "What has changed since your previous report",
  trendSinceLast: "Trend since last report",
  questions: "Questions to ask your doctor",
  progress: "Progress across your reports",
  factorNotes: "Factors that can affect these tests",
  timeNotes: "How quickly these typically change",
  familyNotes: "Worth knowing for your family",
  appointment: "Prepare for your appointment",
  cannotDetermine: "What this report cannot determine",
  labComments: "Lab comments",
  allResults: "Part 2 — All results",
  whatStandsOut: "What stands out",
  whatReadTogether: "What is read together",
  progImproved: "What has improved",
  progImproving: "Moving in the right direction",
  progNeedsAttention: "Worth keeping an eye on",
  progStable: "Staying steady",
  whatToBring: "What to carry",
  whatToTell: "What to tell your doctor",
  yourQuestions: "Your questions",
  nextChecks: "What your doctor may check next",
  part1Framing:
    "Part 1 — clinically significant summary. This is an automatically generated summary, to be read alongside the original lab report and correlated clinically. Part 2 below lists all parameters.",
  forYourDoctor: "For your doctor",
  allWithinRanges: "All of your results are within your lab's reference ranges.",
  labCommentsNote: "Qualitative notes printed on the report (no reference range applies).",
  colTest: "Test", colYourValue: "Your value", colYourLabRange: "Your lab's range",
  colStatus: "Status", colPrevious: "Previous", colCurrent: "Current",
  colDirection: "Direction", colValue: "Value", colUnit: "Unit",
  colRange: "Range", colComment: "Comment",
  st_critical_high: "Critical – high", st_critical_low: "Critical – low",
  st_high: "High", st_low: "Low",
  st_borderline_high: "Borderline high", st_borderline_low: "Borderline low",
  st_normal: "Within range", st_not_compared: "Not compared",
  cc_new: "New", cc_persistent: "Persistent", cc_resolved: "Resolved",
  cc_improved: "Improved", cc_worsened: "Worsened", cc_stable: "Stable",
  dir_up: "Up", dir_down: "Down", dir_none: "No change",
};

/**
 * Locales whose doctor PDF renders translated labels (the rest get English).
 * NIGHT5 Task 4: hi. NIGHT6 Task 3: + te, ta, kn (each has a `pdf` namespace in
 * its locales/<code>.json and an embedded Noto font in the renderer).
 */
export const PDF_LOCALES: ReadonlySet<string> = new Set(["hi", "te", "ta", "kn"]);

/** Build labels from a next-intl translator for the "pdf" namespace (route side). */
export function pdfLabelsFromMessages(lang: string, t: (key: string) => string): DoctorPdfLabels {
  const out: DoctorPdfLabels = { lang };
  for (const key of Object.keys(EN_PDF_LABELS)) {
    if (key === "lang") continue;
    out[key] = t(key);
  }
  return out;
}

const STATUS_KEY: Record<string, string> = {
  critical_high: "st_critical_high", critical_low: "st_critical_low",
  high: "st_high", low: "st_low",
  borderline_high: "st_borderline_high", borderline_low: "st_borderline_low",
  normal: "st_normal",
};

export function statusWord(flag: string, labels: DoctorPdfLabels = EN_PDF_LABELS): string {
  return labels[STATUS_KEY[flag] ?? "st_not_compared"] ?? EN_PDF_LABELS[STATUS_KEY[flag] ?? "st_not_compared"];
}

/** A greyscale-legible icon glyph paired with the word (never colour alone). */
function statusIcon(flag: string): string {
  if (flag === "critical_high" || flag === "high" || flag === "borderline_high")
    return "▲";
  if (flag === "critical_low" || flag === "low" || flag === "borderline_low")
    return "▼";
  if (flag === "normal") return "●";
  return "–";
}

function statusColor(flag: string): string {
  if (flag.startsWith("critical")) return "#b91c1c";
  if (flag === "high" || flag === "low") return "#b45309";
  if (flag.startsWith("borderline")) return "#b45309";
  if (flag === "normal") return "#2e7d52";
  return "#5b6673";
}

/** FIX-2 — "40-49" → "40–49 years"; "under 18"/"80+" kept as-is + " years". */
export function formatAgeBand(band: string): string {
  const t = band.trim();
  if (!t) return t;
  if (/^\d+-\d+$/.test(t)) return `${t.replace("-", "–")} years`;
  return t.includes("year") ? t : `${t} years`;
}

/** Title-case a single word ("male" → "Male", "M" left as printed by extractor). */
export function titleCase(s: string): string {
  const t = s.trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : t;
}

function rangeText(p: { refLow: number | null; refHigh: number | null; hasRange: boolean; unit: string }): string {
  // FIX-6 — a one-sided printed range renders as "<high" / ">low", never "—–high".
  if (p.hasRange && p.refLow === null && p.refHigh !== null) return `<${p.refHigh} ${p.unit}`.trim();
  if (p.hasRange && p.refHigh === null && p.refLow !== null) return `>${p.refLow} ${p.unit}`.trim();
  if (!p.hasRange || p.refLow === null || p.refHigh === null) return "No range printed";
  return `${p.refLow}–${p.refHigh} ${p.unit}`.trim();
}

/**
 * NIGHT1B task-12 — previous value(s) with the range as printed then, beneath the
 * current value: "prev 6.7 (4–5.6)". Honest across labs — the range moves too.
 */
function priorCell(p: DoctorSummaryParam): string {
  const priors = p.priorReadings ?? [];
  if (priors.length === 0) return "";
  const lines = priors.map((r) => {
    const range =
      r.refLow !== null && r.refHigh !== null
        ? ` (${r.refLow}–${r.refHigh})`
        : r.refHigh !== null
          ? ` (<${r.refHigh})`
          : r.refLow !== null
            ? ` (>${r.refLow})`
            : "";
    return `prev ${r.value}${range}`;
  });
  return `<div class="note">${esc(lines.join(" · "))}</div>`;
}

/**
 * FIX-1 — the full named-band table for a multi-band parameter, marking the band
 * the patient's value falls in. Empty string for a simple single-range param.
 */
function bandsCell(p: DoctorSummaryParam): string {
  // Prefer the lab's own printed bands; else fall back to the published scale
  // (KDIGO eGFR, ADA fasting glucose, …) — NIGHT1B task-13.
  const printed = parseDisplayBands(p.refText);
  let bands = printed;
  let active = bandIndexForValue(printed, p.value);
  if (printed.length < 2) {
    const scale = valueBandScale(p.name, p.value, p.enteredByHand ? p.unit : undefined);
    if (!scale || scale.activeIndex < 0) return "";
    bands = scale.bands;
    active = scale.activeIndex;
  }
  const rows = bands
    .map(
      (b, i) =>
        `<tr${i === active ? ' style="font-weight:600"' : ""}><td>${esc(b.label)}${
          i === active ? " ◄" : ""
        }</td><td class="num">${esc(b.text)}</td></tr>`,
    )
    .join("");
  return `<table class="bands"><tbody>${rows}</tbody></table>`;
}

function statusCell(flag: string): string {
  return `<span style="color:${statusColor(flag)};white-space:nowrap"><span aria-hidden="true">${statusIcon(flag)}</span> ${esc(statusWord(flag))}</span>`;
}

function directionWord(d: DoctorSummaryChange["direction"]): string {
  return d === "up" ? "Up ▲" : d === "down" ? "Down ▼" : "No change –";
}

/** Session 1 Task 7 — the plain label for a change classification (localisable). */
export function changeClassLabel(c: ChangeClass, labels: DoctorPdfLabels = EN_PDF_LABELS): string {
  const key = `cc_${c}`;
  return labels[key] ?? EN_PDF_LABELS[key];
}

/** Build the full doctor-summary HTML document. */
export function buildDoctorSummaryHtml(data: DoctorSummaryData): string {
  const flagged = data.params.filter((p) => isFlagged(p.flag));
  const dateLabel = data.reportDate
    ? `Report date: ${esc(data.reportDate)}`
    : `Uploaded: ${esc(data.uploadDate)} (report printed no date)`;

  const headerMeta = [
    dateLabel,
    data.labName ? `Lab: ${esc(data.labName)}` : "",
    data.patientName ? `Patient: ${esc(data.patientName)}` : "",
    data.patientAge ? `Age: ${esc(formatAgeBand(data.patientAge))}` : "",
    data.patientSex ? `Sex: ${esc(titleCase(data.patientSex))}` : "",
    data.personName ? `Person: ${esc(data.personName)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  // Whose report this is — the extracted patient name is preferred, falling back
  // to a family-member label.
  const whose = data.patientName || data.personName;

  // Section 0 — the report-level reading (Phase 8.1). The most useful thing to
  // hand a doctor: what stands out, what is read together (cited), what is steady.
  const s = data.summary;
  const showStandOut = s.partA.length > 0;
  // Session 3 Task 4 — the calm triage line at the top of the reading.
  const triageBlock = s.triageText
    ? `<section><p class="note" data-testid="pdf-triage">${esc(s.triageText)}</p></section>`
    : "";
  const section0 = s.hasContent
    ? `<section>
      <h2>Reading of your report</h2>
      ${
        showStandOut
          ? `<p><strong>What stands out</strong></p><ul>${s.partA.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
          : ""
      }
      ${
        s.partB.length > 0
          ? `<p><strong>What is read together</strong></p><ul>${s.partB.map((b) => `<li>${esc(b.text)}</li>`).join("")}</ul>`
          : ""
      }
      ${s.partC.trim() ? `<p>${esc(s.partC)}</p>` : ""}
    </section>`
    : "";

  // Section 1 — Values needing discussion (flagged only).
  const section1 =
    flagged.length > 0
      ? `<section>
      <h2>Values worth discussing</h2>
      <table>
        <thead><tr><th>Test</th><th>Your value</th><th>Your lab's range</th><th>Status</th></tr></thead>
        <tbody>
        ${flagged
          .map(
            (p) => `<tr>
              <td><strong>${esc(p.name)}</strong>${p.method ? `<div class="note">Method: ${esc(p.method)}</div>` : ""}${p.explanation ? `<div class="note">${esc(p.explanation)}</div>` : `<div class="note">${esc(ESCALATION)}</div>`}</td>
              <td class="num">${esc(p.valueDisplay ?? String(p.value))} ${esc(p.unit)}${priorCell(p)}</td>
              <td class="num">${esc(rangeText(p))}${bandsCell(p)}</td>
              <td>${statusCell(p.flag)}</td>
            </tr>`,
          )
          .join("")}
        </tbody>
      </table>
    </section>`
      : `<section><h2>Values worth discussing</h2><p>All of your results are within your lab's reference ranges.</p></section>`;

  // Section 2 — What has changed (only when a previous report exists).
  const section2 =
    data.changes.length > 0
      ? `<section>
      <h2>What has changed since your previous report</h2>
      <table>
        <thead><tr><th>Test</th><th>Previous</th><th>Current</th><th>Direction</th></tr></thead>
        <tbody>
        ${data.changes
          .map(
            (c) => `<tr>
              <td>${esc(c.name)}</td>
              <td class="num">${esc(String(c.previous))} ${esc(c.unit)}</td>
              <td class="num">${esc(String(c.current))} ${esc(c.unit)}</td>
              <td>${esc(directionWord(c.direction))}</td>
            </tr>`,
          )
          .join("")}
        </tbody>
      </table>
    </section>`
      : "";

  // Session 1 Task 7, Section 1 — Trend since last report (classification per
  // flagged parameter). Only when a previous report exists (trends non-empty).
  const sinceDate = data.previousReportDate ? ` since ${esc(data.previousReportDate)}` : "";
  const trendSection =
    data.trends.length > 0
      ? `<section data-testid="pdf-trend">
      <h2>Trend since last report</h2>
      <ul>
        ${data.trends
          .map(
            (t) =>
              `<li><strong>${esc(t.name)}</strong>: ${esc(t.valueDisplay ?? String(t.value))} ${esc(t.unit)} — ${esc(changeClassLabel(t.changeClass))}${sinceDate}</li>`,
          )
          .join("")}
      </ul>
    </section>`
      : "";

  // Session 1 Task 7, Section 3 — What this report cannot determine (Task 3).
  const cannotDetermineSection =
    s.cannotDetermine.length > 0
      ? `<section data-testid="pdf-cannot-determine">
      <h2>What this report cannot determine</h2>
      <ul>${s.cannotDetermine.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    </section>`
      : "";

  // Section 3 — Questions to ask.
  const section3 =
    data.questionGroups.length > 0
      ? `<section>
      <h2>Questions to ask your doctor</h2>
      ${data.questionGroups
        .map(
          (g) => `<h3>${esc(g.title)}</h3><ol>${g.questions
            .map((q) => `<li>${esc(q)}</li>`)
            .join("")}</ol>`,
        )
        .join("")}
    </section>`
      : "";

  // Session 4 Task 4/5 — per-parameter care notes (factors, timing, family).
  const noteBlock = (title: string, testId: string, notes: Array<{ name: string; note: string }>) =>
    notes.length > 0
      ? `<section data-testid="${testId}"><h2>${esc(title)}</h2><ul>${notes
          .map((n) => `<li><strong>${esc(n.name)}:</strong> ${esc(n.note)}</li>`)
          .join("")}</ul></section>`
      : "";
  // Session 4 Task 6 — the progress narrative (3+ reports).
  const pr = data.progress;
  const progressGroup = (label: string, items: { trendSentence: string }[]) =>
    items.length > 0 ? `<p><strong>${esc(label)}</strong></p><ul>${items.map((i) => `<li>${esc(i.trendSentence)}</li>`).join("")}</ul>` : "";
  const progressSection =
    pr && pr.hasContent
      ? `<section data-testid="pdf-progress"><h2>Progress across your reports</h2>${progressGroup("What has improved", pr.improved)}${progressGroup("Moving in the right direction", pr.improving)}${progressGroup("Worth keeping an eye on", pr.needsAttention)}${progressGroup("Staying steady", pr.stable)}</section>`
      : "";

  const factorSection = noteBlock("Factors that can affect these tests", "pdf-factor-notes", data.factorNotes);
  const timeSection = noteBlock("How quickly these typically change", "pdf-time-notes", data.timeNotes);
  const familySection = noteBlock("Worth knowing for your family", "pdf-family-notes", data.familyNotes);

  // Session 4 Task 3 — the appointment preparation guide (A–D).
  const ag = data.appointmentGuide;
  const agList = (items: string[]) => `<ul>${items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const appointmentSection = `<section data-testid="pdf-appointment-guide">
      <h2>Prepare for your appointment</h2>
      <h3>What to carry</h3>${agList(ag.whatToBring)}
      <h3>What to tell your doctor</h3>${agList(ag.whatToTell)}
      ${ag.questions.length > 0 ? `<h3>Your questions</h3>${agList(ag.questions)}` : ""}
      <h3>What your doctor may check next</h3>${agList(ag.nextChecks)}
    </section>`;

  // Section 3b — Lab comments (Task 9B): qualitative morphology findings, verbatim.
  // No status word, no ValueLine — nothing numeric to compare against.
  const labCommentsSection =
    data.labComments.length > 0
      ? `<section data-testid="pdf-lab-comments">
      <h2>Lab comments</h2>
      <p class="note">Qualitative notes printed on the report (no reference range applies).</p>
      <table>
        <thead><tr><th>Test</th><th>Comment</th></tr></thead>
        <tbody>
        ${data.labComments
          .map(
            (c) => `<tr data-lab-comment="1">
            <td>${esc(c.name)}</td>
            <td>${esc(c.text)}</td>
          </tr>`,
          )
          .join("")}
        </tbody>
      </table>
    </section>`
      : "";

  // Section 4 — All results (every parameter).
  const section4 = `<section>
    <h2>All results</h2>
    <table>
      <thead><tr><th>Test</th><th>Value</th><th>Unit</th><th>Range</th><th>Status</th></tr></thead>
      <tbody>
      ${data.params
        .map(
          (p) => `<tr data-param="1">
            <td>${esc(p.name)}${p.method ? `<div class="note">Method: ${esc(p.method)}</div>` : ""}</td>
            <td class="num">${esc(String(p.value))}</td>
            <td>${esc(p.unit)}</td>
            <td class="num">${esc(rangeText(p))}</td>
            <td>${statusCell(p.flag)}</td>
          </tr>`,
        )
        .join("")}
      </tbody>
    </table>
  </section>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>For your doctor — ${brand.name}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1c2b3a; font-size: 11pt; line-height: 1.45; margin: 0;
  }
  header { border-bottom: 2px solid #1f6b4a; padding-bottom: 8px; margin-bottom: 14px; }
  .brand { font-size: 15pt; font-weight: 700; color: #1f6b4a; }
  .meta { color: #5b6673; font-size: 9.5pt; margin-top: 3px; }
  h2 { font-size: 12.5pt; margin: 16px 0 6px; }
  h3 { font-size: 10.5pt; margin: 10px 0 4px; color: #5b6673; }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; }
  thead { display: table-header-group; }
  th, td { text-align: left; padding: 5px 6px; border-bottom: 1px solid #e7e0d6; vertical-align: top; }
  th { font-size: 9pt; text-transform: uppercase; letter-spacing: .03em; color: #5b6673; }
  td.num { white-space: nowrap; }
  table.bands { width: auto; margin-top: 4px; }
  table.bands td { border-bottom: none; padding: 1px 8px 1px 0; font-size: 8.5pt; color: #5b6673; }
  .note { color: #5b6673; font-size: 9pt; margin-top: 2px; }
  ol { margin: 4px 0 4px 18px; padding: 0; }
  li { margin-bottom: 3px; }
  footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #e7e0d6; color: #5b6673; font-size: 8.5pt; }
</style>
</head>
<body>
  <header>
    <div class="brand">${brand.name}</div>
    <div class="meta">For your doctor${whose ? ` · ${esc(whose)}` : ""}</div>
    <div class="meta">${headerMeta}</div>
  </header>

  ${data.tumourBanner ? `<section><p class="note" data-testid="pdf-tumour-banner">${esc(data.tumourBanner)}</p></section>` : ""}
  ${triageBlock}
  ${section0}
  ${section1}
  ${section2}
  ${trendSection}
  ${section3}
  ${progressSection}
  ${factorSection}
  ${timeSection}
  ${familySection}
  ${appointmentSection}
  ${cannotDetermineSection}
  ${labCommentsSection}
  ${section4}

  <footer>
    <p>${esc(DISCLAIMER)}</p>
    <p data-testid="pdf-footer-attribution">This summary was generated by ${brand.name} (readmyreport.com). It is educational and not a clinical diagnosis.</p>
    <p>The reference ranges shown come from your own lab report. Generated on ${esc(data.generatedOn)}.</p>
  </footer>
</body>
</html>`;
}

const GROUP_TITLES: Record<string, string> = {
  about_this_result: "About this result",
  what_to_do_next: "What to do next",
  about_retesting: "About retesting",
  about_changes: "Changes since your last report",
  about_the_bigger_picture: "The bigger picture",
};

export interface DoctorSummaryParamInput {
  canonical: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  hasRange: boolean;
  flag: string;
  explanation?: string;
  /** Redesign Phase 2: the cited one-liner (what it does in the body), so the
   * PDF's report reading explains "so what?", not just the numbers. */
  bodyRole?: string;
  /** FINAL task-2 — the value exactly as printed ("<0.005", "Non-Reactive"). */
  valueDisplay?: string;
  /** FIX-1 — verbatim printed reference text, for the named-band table. */
  refText?: string | null;
  /** NIGHT1B task-3 — printed assay method, or null. */
  method?: string | null;
  enteredByHand?: boolean;
}

/**
 * Shape the loaded report data into a DoctorSummaryData. Pure — the route passes
 * DB-derived values, and this computes the flagged set, the cross-report changes
 * (exact numbers only, no percentages, no invented deltas) and the titled
 * question groups.
 */
export function buildDoctorSummaryData(input: {
  params: DoctorSummaryParamInput[];
  priorParams: { canonical: string; value: number; unit: string; flag?: string }[];
  questionGroups: { group: string; questions: string[] }[];
  reportDate: string | null;
  uploadDate: string;
  labName: string | null;
  personName: string | null;
  patientName?: string | null;
  /**
   * FIX-2 ROOT CAUSE: age + sex are NOT missing from extraction — the vision
   * extractor reads them (vision-extract.ts age/sex), the pipeline bands the age
   * and stores age_band + sex (migration 0023), the doctor route loads them, and
   * Meera's context block already includes "age band X, sex Y". The one place they
   * never surfaced was the doctor PDF header. So this is a DISPLAY fix, not an
   * extraction/storage one — and it uses the stored age BAND, not an exact age,
   * because the product deliberately never stores exact age (frozen pii-strip). No
   * new migration (0023 already added the columns).
   */
  patientAge?: string | null;
  patientSex?: string | null;
  generatedOn: string;
  /** Session 1 Task 7 — the previous report's date, for the trend "since" line. */
  previousReportDate?: string | null;
  /** Part B (13.2) — true when the report contains any tumour marker. */
  hasTumourMarkers?: boolean;
  /** Task 9B — qualitative morphology comments carried to the doctor PDF. */
  labComments?: Array<{ name: string; text: string }>;
  /** Session 4 Task 6 — the progress narrative, when 2+ reports exist. */
  progress?: ProgressSummary;
  /** NIGHT1B task-12 — prior readings (most-recent-first, already excludes the
   *  current report) per canonical, each with the range as printed then. */
  priorReadings?: Map<string, PriorReading[]>;
}): DoctorSummaryData {
  const priorByName = new Map(input.priorParams.map((p) => [p.canonical, p]));
  const changes: DoctorSummaryChange[] = [];
  for (const p of input.params) {
    const prior = priorByName.get(p.canonical);
    if (!prior || prior.value === p.value) continue;
    changes.push({
      name: p.canonical,
      previous: prior.value,
      current: p.value,
      unit: p.unit || prior.unit,
      direction: p.value > prior.value ? "up" : "down",
    });
  }

  // Session 1 Task 7 — trend since the previous report with the Task 4
  // classification. The previous flag is read against THIS report's range (a
  // same-lab assumption, as the compare view makes) when the prior row did not
  // carry its own flag. Only parameters that are flagged now, or newly back in
  // range (resolved), are surfaced — the doctor-relevant movers.
  const trends: DoctorSummaryTrend[] = [];
  for (const p of input.params) {
    const prior = priorByName.get(p.canonical);
    if (!prior) continue;
    const arrow: "up" | "down" | null =
      p.value > prior.value ? "up" : p.value < prior.value ? "down" : null;
    let previousFlag: string | null = prior.flag ?? null;
    if (previousFlag == null && p.hasRange && p.refLow !== null && p.refHigh !== null) {
      previousFlag =
        prior.value < p.refLow ? "low" : prior.value > p.refHigh ? "high" : "normal";
    }
    const changeClass = classifyChange(p.flag, previousFlag, arrow);
    if (changeClass === "stable") continue;
    trends.push({
      name: p.canonical,
      value: p.value,
      unit: p.unit,
      valueDisplay: p.valueDisplay,
      changeClass,
    });
  }

  // FIX-9 — decide which parameters may carry a medication (factor) note in the
  // PDF: flagged, or part of a fired "read together" combination rule.
  const readTogether = readTogetherNames(
    input.params.map((p) => ({ canonical: p.canonical, flag: p.flag })),
  );
  const isFlaggedFlag = (f: string) =>
    f === "low" || f === "high" || f.startsWith("borderline") || f.startsWith("critical");
  const showFactorNote = (name: string, flag: string) =>
    isFlaggedFlag(flag) || readTogether.has(name);

  // Deterministic report summary (Phase 8.1) — same builder as the results page.
  const synthParams: SynthParam[] = input.params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
    bodyRole: p.bodyRole,
    word:
      p.valueDisplay && p.refText && !/\d/.test(p.valueDisplay)
        ? { value: p.valueDisplay, expected: p.refText.replace(/\s+/g, " ").trim() }
        : undefined,
  }));

  return {
    reportDate: input.reportDate,
    uploadDate: input.uploadDate,
    labName: input.labName,
    personName: input.personName,
    patientName: input.patientName ?? null,
    patientAge: input.patientAge ?? null,
    patientSex: input.patientSex ?? null,
    generatedOn: input.generatedOn,
    tumourBanner: input.hasTumourMarkers ? TUMOUR_MARKER_BANNER : undefined,
    labComments: (input.labComments ?? []).filter((c) => c && c.name && c.text),
    trends,
    previousReportDate: input.previousReportDate ?? null,
    // FIX-7 — uncapped Part A: the PDF lists EVERY flagged parameter (no cards to
    // scroll to), so there is no "another N … listed below" line.
    summary: buildReportSummary(synthParams, { partACap: Infinity }),
    // Session 4 Task 3 — the appointment guide, from this report's params +
    // its already-generated patient-perspective questions.
    appointmentGuide: buildAppointmentGuide({
      params: input.params.map((p) => ({ canonical: p.canonical, flag: p.flag })),
      questions: input.questionGroups.flatMap((g) => g.questions),
    }),
    // Session 4 Task 4/5 — per-parameter care notes for report parameters that
    // carry them (medication interference, time-to-change, family context).
    // FIX-9 — medication (factor) notes belong in the PDF only for a FLAGGED
    // parameter, or one the doctor is reading together with others. A note on a
    // within-range value (e.g. B12 311 pg/mL, normal) is noise on a doctor sheet;
    // it still shows on the educational parameter PAGE regardless of flag.
    factorNotes: input.params
      .filter((p) => showFactorNote(p.canonical, p.flag))
      .map((p) => ({ name: p.canonical, note: getParameterPageByCanonical(p.canonical)?.medicationNote }))
      .filter((x): x is { name: string; note: string } => !!x.note),
    timeNotes: input.params
      .map((p) => ({ name: p.canonical, note: getParameterPageByCanonical(p.canonical)?.timeContext }))
      .filter((x): x is { name: string; note: string } => !!x.note),
    familyNotes: input.params
      .map((p) => ({ name: p.canonical, note: getParameterPageByCanonical(p.canonical)?.familyContext }))
      .filter((x): x is { name: string; note: string } => !!x.note),
    progress: input.progress,
    params: input.params.map((p) => ({
      name: p.canonical,
      value: p.value,
      unit: p.unit,
      refLow: p.refLow,
      refHigh: p.refHigh,
      hasRange: p.hasRange,
      flag: p.flag,
      explanation: p.explanation,
      valueDisplay: p.valueDisplay,
      refText: p.refText ?? null,
      method: p.method ?? null,
      ...(p.enteredByHand ? { enteredByHand: true } : {}),
      // NIGHT1B task-12 — up to 3 prior readings with their then-printed range.
      priorReadings: (input.priorReadings?.get(p.canonical) ?? []).slice(0, 3),
    })),
    changes,
    questionGroups: input.questionGroups
      .filter((g) => g.questions.length > 0)
      .map((g) => ({
        title: GROUP_TITLES[g.group] ?? "Questions",
        questions: g.questions,
      })),
  };
}

/** A sensible download filename that includes the report date. */
export function doctorSummaryFilename(data: DoctorSummaryData): string {
  const date = (data.reportDate || data.uploadDate || "report").replace(/[^0-9A-Za-z-]/g, "-");
  return `for-your-doctor-${date}.pdf`;
}
