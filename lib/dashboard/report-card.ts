/**
 * lib/dashboard/report-card.ts — pure view-model builders for the dashboard
 * report-history cards (Day 9). No I/O; unit-tested directly.
 *
 * Each card surfaces, in priority order: the TEST date (report_date, or the
 * upload date clearly labelled when the report printed none), the LAB name (or
 * "Lab not identified"), the PANEL summary (human labels, capped), the FLAG
 * count (colour + icon + text), and a single HEADLINE value (the most
 * clinically relevant flagged result, or nothing when all are within range).
 */

export type CardTone = "good" | "warn" | "critical" | "muted";

export interface CardParam {
  canonical: string;
  value: number | null;
  unit: string | null;
  flag: string;
  refLow: number | null;
  refHigh: number | null;
}

export interface DashboardReport {
  id: string;
  created_at: string;
  report_date: string | null;
  lab_name: string | null;
  panel_summary: string[] | null;
  status: string;
  /** The extracted patient name, ALREADY DECRYPTED by the caller (the builder
   *  stays pure/I-O-free). null when the report printed/extracted none — older
   *  reports predate extraction and must NOT be backfilled (Phase 3.2). */
  patientName?: string | null;
  /** The family member this report is for (Phase 4); null = the account holder. */
  member_id?: string | null;
}

export interface ReportCardVM {
  id: string;
  status: string;
  testDate: { label: string; isUpload: boolean; iso?: string };
  labName: string;
  panels: { labels: string[]; moreCount: number };
  flags: { count: number; tone: CardTone; label: string; unreadable: boolean };
  /** The patient name when one exists, else null (Phase 3.3). NEVER a
   *  placeholder like "null" / "Unknown" — a null renders nothing. This is what
   *  makes a family member's report identifiable at a glance (S4). */
  patientName: string | null;
  // Finding 4: the card no longer surfaces a single headline value — showing one
  // parameter out of many implied a priority we have not earned ("7 flagged is
  // enough"). The flag COUNT stays. `pickHeadline` remains for the summary/PDF.
}

/**
 * The date line for a report card — ALWAYS labelled, never a bare date (Phase
 * 3.1). A printed test date reads "Tested 24 Oct 2024"; when the report printed
 * none we show the upload date, explicitly labelled "Uploaded 29 Aug 2026". On a
 * family member's report the distinction matters more, so it is never dropped.
 */
export function reportDateLine(testDate: { label: string; isUpload: boolean }): string {
  return testDate.isUpload ? `Uploaded ${testDate.label}` : `Tested ${testDate.label}`;
}

/** Normalise an extracted name to a display value or null (never a placeholder). */
export function displayPatientName(name: string | null | undefined): string | null {
  const trimmed = (name ?? "").trim();
  return trimmed.length ? trimmed : null;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Format a YYYY-MM-DD (or ISO timestamp) as "10 Oct 2024" without TZ drift. */
export function formatDmy(value: string): string {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return value;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12) return value;
  return `${d} ${MONTHS[mo - 1]} ${y}`;
}

// Map DB parameter categories AND panel slugs → human labels. Falls back to a
// title-cased key so a new category still renders something sensible.
const PANEL_LABELS: Record<string, string> = {
  hematology: "CBC",
  cbc: "CBC",
  lipids: "Lipid Profile",
  lipid: "Lipid Profile",
  liver: "Liver Function",
  hepatic: "Liver Function",
  renal: "Kidney Function",
  kidney: "Kidney Function",
  thyroid: "Thyroid",
  diabetes: "Diabetes",
  vitamins: "Vitamins",
  minerals: "Minerals",
  electrolytes: "Electrolytes",
  iron: "Iron Studies",
  cardiac: "Cardiac Markers",
  inflammation: "Inflammation",
  urine: "Urine",
  hormones: "Hormones",
};

/** 30 Dec 2026 — the dashboard locale key for an English panel label, if any. */
const PANEL_KEY: Record<string, string> = {
  CBC: "panelCBC", "Lipid Profile": "panelLipid", "Liver Function": "panelLiver", "Kidney Function": "panelKidney",
  Thyroid: "panelThyroid", Diabetes: "panelDiabetes", Vitamins: "panelVitamins", Minerals: "panelMinerals",
  Electrolytes: "panelElectrolytes", "Iron Studies": "panelIron", "Cardiac Markers": "panelCardiac",
  Inflammation: "panelInflammation", Urine: "panelUrine", Hormones: "panelHormones",
};
export function panelLabelKey(label: string): string | null {
  return PANEL_KEY[label] ?? null;
}

/** A card date in the reader's language ("27 दिस॰ 2026"), Western digits always. */
export function localDate(iso: string | undefined, fallback: string, htmlLang: string): string {
  if (!iso || htmlLang === "en") return fallback;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return fallback;
  try {
    return new Intl.DateTimeFormat(`${htmlLang}-u-nu-latn`, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
      new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])),
    );
  } catch {
    return fallback;
  }
}

export function panelLabel(key: string): string {
  const k = (key ?? "").trim().toLowerCase();
  if (PANEL_LABELS[k]) return PANEL_LABELS[k];
  if (!k) return "";
  return k
    .split(/[\s_-]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const FLAGGED = new Set([
  "low",
  "high",
  "borderline_low",
  "borderline_high",
  "critical_low",
  "critical_high",
]);

function isCritical(flag: string): boolean {
  return flag === "critical_low" || flag === "critical_high";
}

/** Human flag label for the headline, e.g. "High", "Low", "Critical". */
export function flagLabel(flag: string): string {
  switch (flag) {
    case "critical_low":
      return "Critical low";
    case "critical_high":
      return "Critical high";
    case "high":
      return "High";
    case "low":
      return "Low";
    case "borderline_high":
      return "Slightly high";
    case "borderline_low":
      return "Slightly low";
    default:
      return "";
  }
}

/** How far outside its range a value sits, as a fraction of the range width. */
function outsideProportion(p: CardParam): number {
  if (p.value === null || p.refLow === null || p.refHigh === null) return 0;
  const width = p.refHigh - p.refLow;
  if (!(width > 0)) return 0;
  if (p.value > p.refHigh) return (p.value - p.refHigh) / width;
  if (p.value < p.refLow) return (p.refLow - p.value) / width;
  return 0;
}

/**
 * Pick the single most clinically relevant flagged parameter: critical first,
 * then the value furthest outside its range as a proportion of the range width.
 * Returns null when nothing is flagged.
 */
export function pickHeadline(params: readonly CardParam[]): CardParam | null {
  const flagged = params.filter((p) => FLAGGED.has(p.flag) && p.value !== null);
  if (!flagged.length) return null;
  return [...flagged].sort((a, b) => {
    const ca = isCritical(a.flag) ? 1 : 0;
    const cb = isCritical(b.flag) ? 1 : 0;
    if (ca !== cb) return cb - ca;
    return outsideProportion(b) - outsideProportion(a);
  })[0];
}

export function buildReportCard(
  report: DashboardReport,
  params: readonly CardParam[],
): ReportCardVM {
  const testDate = report.report_date
    ? { label: formatDmy(report.report_date), isUpload: false, iso: report.report_date.slice(0, 10) }
    : { label: formatDmy(report.created_at), isUpload: true, iso: report.created_at.slice(0, 10) };

  const labName = report.lab_name?.trim() || "Lab not identified";

  const allLabels = (report.panel_summary ?? []).map(panelLabel).filter(Boolean);
  const panels = {
    labels: allLabels.slice(0, 3),
    moreCount: Math.max(0, allLabels.length - 3),
  };

  // A report with no readable results (only unparsed / none) is not "0 flagged".
  const readable = params.filter((p) => p.flag === "normal" || FLAGGED.has(p.flag));
  const flaggedParams = params.filter((p) => FLAGGED.has(p.flag));
  const anyCritical = flaggedParams.some((p) => isCritical(p.flag));

  let flags: ReportCardVM["flags"];
  if (readable.length === 0) {
    flags = { count: 0, tone: "muted", label: "No results could be read", unreadable: true };
  } else if (flaggedParams.length === 0) {
    flags = { count: 0, tone: "good", label: "All within range", unreadable: false };
  } else {
    flags = {
      count: flaggedParams.length,
      tone: anyCritical ? "critical" : "warn",
      label: `${flaggedParams.length} flagged`,
      unreadable: false,
    };
  }

  return {
    id: report.id,
    status: report.status,
    testDate,
    labName,
    panels,
    flags,
    patientName: displayPatientName(report.patientName),
  };
}

/**
 * Failed reports gave the reader nothing and must NEVER appear in the list
 * (finding 2). They are RETAINED in the DB (deletion would lose diagnostic
 * signal) but filtered from every display. Reports still processing
 * (queued / ocr / extracting / analyzing) DO appear with their processing state
 * — only terminal `failed` is hidden.
 */
export function visibleReports<T extends DashboardReport>(
  reports: readonly T[],
): T[] {
  return reports.filter((r) => r.status !== "failed");
}

/** Sort reports by report_date desc, falling back to created_at when null. */
export function sortReports<T extends DashboardReport>(reports: readonly T[]): T[] {
  const key = (r: DashboardReport) => new Date(r.report_date ?? r.created_at).getTime();
  return [...reports].sort((a, b) => key(b) - key(a));
}
