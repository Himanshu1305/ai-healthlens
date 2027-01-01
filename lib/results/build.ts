/**
 * lib/results/build.ts — merge DB rows + AI analysis into the results view model.
 *
 * The separation the whole product rests on:
 *   - flag + range come from report_parameters (DETERMINISTIC, trusted)
 *   - explanatory prose + doctor questions come from analyses.output (AI)
 * The AI never determines a flag or a range here. Pure + testable (no I/O), so
 * the async server component stays thin (see lesson #10).
 */
import { middleBandFor } from "@/lib/results/bands";
import type { AnalysisOutput } from "@/lib/types";
import {
  computeSummary,
  orderParameters,
  shouldLeadWithUrgent,
  type ParamLike,
  type Summary,
} from "@/lib/results/summary";
import { sanitizeUnit } from "@/lib/results/unit";

export interface DbReportParameter {
  parameter_id: string | null;
  raw_name: string | null;
  value: number | null;
  canonical_value: number | null;
  unit: string | null;
  ref_low: number | null;
  ref_high: number | null;
  ref_source: string | null;
  /** RANGES Phase 3 — the full printed band text, for showing every band. */
  ref_text?: string | null;
  flag: string;
  quality_flags?: string[] | null;
  /** 31 Dec 2026 — carries ";page:N" for multi-page PDFs. */
  source_location?: string | null;
  /** FINAL task-2 — the value exactly as printed ("<0.005", "Non-Reactive"). */
  value_text?: string | null;
  /** FINAL task-2 — printed operator: 'none' | 'lessThan' | 'greaterThan'. */
  value_operator?: string | null;
  /** NIGHT1B task-3 — the assay method printed for this parameter (HPLC, CMIA,
   *  Enzymatic, …), captured verbatim during extraction. null/absent when the lab
   *  printed none — NEVER invented or carried over from another parameter. */
  method?: string | null;
  /** 30 Dec 2026 — the lab's printed note for this test (migration 0038). */
  lab_note?: string | null;
  // Embedded dictionary row (supabase select embed); null for unmatched rows.
  parameters?: { display_name?: string | null; canonical_unit?: string | null } | null;
}

/**
 * Why a value has flag "unparsed", so the card shows the RIGHT message and never
 * pairs "couldn't read this value" with "within your lab's range":
 *   - "no_range": the value was read fine, but the lab printed no usable range.
 *   - "unreadable": the value itself could not be parsed as a number.
 * `null` when the flag was computed (normal/low/high/borderline/critical).
 */
export type UnparsedReason = "no_range" | "calculated" | "unreadable" | null;

/** 30 Dec 2026 — values a lab WORKS OUT from other results (eAG, eGFR, HOMA %B/%S,
 *  ratios). They usually carry no separate printed range; saying "couldn't
 *  compare" read as a failure. */
const CALCULATED_NAME =
  /\b(eAG|estimated average glucose|eGFR|glomerular filtration|beta cell|insulin sensitivity|HOMA|ratio)\b|%\s*[BS]\b|\w\s*\/\s*\w/i;
/**
 * 31 Dec 2026 — the name the lab printed, when it differs enough from ours that
 * a reader could not find the test in their report ("SGOT/SGPT" for "AST/ALT
 * Ratio"). Null when the names match apart from case, spacing, symbols, one
 * containing the other, or a small spelling difference (Haemoglobin/Hemoglobin).
 */
/** 31 Dec 2026 — the page number stored in source_location (";page:N"). */
export function pageFromLocation(loc: string | null | undefined): number | null {
  const m = /;page:(\d{1,3})\b/.exec(loc ?? "");
  return m ? Number(m[1]) : null;
}

export function printedNameIfDifferent(raw: string | null | undefined, canonical: string): string | null {
  const r = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!r) return null;
  // 1 Jan 2027 — never show a name our privacy filter has touched.
  if (r.includes("[redacted]")) return null;
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const a = key(r);
  const b = key(canonical);
  if (!a || !b || a === b || a.includes(b) || b.includes(a)) return null;
  // Same words in another order ("Cholesterol - HDL" / "HDL Cholesterol").
  const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join(" ");
  if (words(r) === words(canonical)) return null;
  if (Math.max(a.length, b.length) <= 20 && editDistance(a, b) <= 2) return null;
  return r.length > 70 ? `${r.slice(0, 67).trimEnd()}…` : r;
}

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

export function isCalculatedName(name: string): boolean {
  return CALCULATED_NAME.test(name);
}

export interface DisplayParam extends ParamLike {
  rawName: string;
  /** 31 Dec 2026 — the range came from the lab's age/sex table for this test. */
  rangeFromTable?: boolean;
  /** 31 Dec 2026 — the PDF page this test was read from (multi-page PDFs). */
  page?: number;
  /** 31 Dec 2026 — the lab's named middle band the value sits in ("Average risk"). */
  middleBand?: string;
  refSource: string;
  matched: boolean;
  /** Does a usable reference range exist (drives whether we show the range row)? */
  hasRange: boolean;
  unparsedReason: UnparsedReason;
  /** RANGES Phase 3 — the verbatim printed band text (for showing all bands). */
  refText: string | null;
  /**
   * FINAL task-2 — the value to SHOW when it differs from the bare number:
   *   - detection limit → "<0.005" / ">10000"
   *   - qualitative     → "Non-Reactive"
   * undefined for an ordinary numeric (render `value` as before).
   */
  displayValue?: string;
  /** FINAL task-2 — a qualitative result: render as text, no ValueLine, no flag.
   *  Optional so hand-built fixtures/tests default it to false (undefined). */
  isQualitative?: boolean;
  /** 30 Dec 2026 — the lab's own printed note for this test, verbatim, or null. */
  labNote?: string | null;
  /** NIGHT1B task-3 — the printed assay method, or null when absent. Display-only
   *  secondary metadata; never invented. */
  method?: string | null;
  /** Typed in by hand (/enter-results): published scales apply only when the
   *  typed unit is theirs. Absent for uploads. */
  enteredByHand?: boolean;
}

/** Mirror of the pipeline's usable-range test (see flagFromBounds). */
function hasUsableRange(low: number | null, high: number | null): boolean {
  const hasLow = low !== null && Number.isFinite(low);
  const hasHigh = high !== null && Number.isFinite(high);
  if (!hasLow && !hasHigh) return false;
  if ((low ?? 0) === 0 && (high ?? 0) === 0) return false; // 0/0 artefact
  return true;
}

export type AnalysisParam = AnalysisOutput["parameters"][number];

export interface ResultsView {
  params: DisplayParam[]; // ordered: attention-worthy first
  summary: Summary;
  urgent: boolean;
  analysisByName: Record<string, AnalysisParam>;
  doctorQuestions: string[];
}

function toDisplay(row: DbReportParameter): DisplayParam {
  const matched = row.parameter_id !== null && row.parameter_id !== undefined;
  const canonical =
    row.parameters?.display_name || row.raw_name || "Unknown parameter";

  // BUG 6 — the lab's PRINTED unit is authoritative; never relabel a value to a
  // different unit. The old rule always showed the dictionary `canonical_unit`
  // for a matched row, so a platelet count printed as "1.61 Lakhs/cumm" (no
  // conversion factor, so canonical_value stayed 1.61) rendered as "1.61 /µL" —
  // clinically absurd. We now display the value, unit AND range in ONE scale:
  //   - if the reference range came from our canonical dictionary, show the
  //     canonical value + canonical unit (consistent with that range);
  //   - otherwise (printed range, or none) show exactly what the lab printed.
  // This keeps value/range/unit/flag in agreement and honours the printed unit.
  const rangeIsCanonical =
    matched &&
    row.ref_source != null &&
    row.ref_source !== "printed_range" &&
    row.ref_source !== "none";
  // RANGES safety (Bug 2): strip any reference-band label that leaked into the
  // printed unit ("mg/dL Low" → "mg/dL"), so an in-range value never renders as a
  // pseudo-flag. Canonical-dictionary units are already clean; sanitising them is
  // a no-op. Applied at display so it protects already-stored reports too.
  // A typed value with no typed unit stays unitless — never borrow the
  // dictionary's unit for it.
  const enteredByHand = (row.quality_flags ?? []).includes("manual_entry");
  const unit = sanitizeUnit(
    rangeIsCanonical
      ? row.parameters?.canonical_unit || row.unit || ""
      : row.unit || (matched && !enteredByHand ? row.parameters?.canonical_unit : null) || "",
  );
  const rawVal = rangeIsCanonical
    ? (row.canonical_value ?? row.value)
    : (row.value ?? row.canonical_value);
  const valueNumeric = rawVal !== null && rawVal !== undefined && Number.isFinite(rawVal);
  const storedFlag = row.flag ?? "unparsed";
  // 31 Dec 2026 — a value in one of the lab's named MIDDLE bands ("Average risk",
  // "Borderline", "Prediabetes") is shown as that band, not as plain "high".
  const middleBand = valueNumeric ? middleBandFor(storedFlag, rawVal as number, row.ref_text) : null;
  const flag = middleBand ? (storedFlag === "high" ? "borderline_high" : "borderline_low") : storedFlag;
  const hasRange = hasUsableRange(row.ref_low ?? null, row.ref_high ?? null);

  // Distinguish the two "unparsed" situations so the card can show the correct,
  // non-contradictory message (Phase 4 / BUG 5).
  let unparsedReason: UnparsedReason = null;
  if (flag === "unparsed") {
    unparsedReason =
      valueNumeric && !hasRange
        ? isCalculatedName(`${row.raw_name ?? ""} ${canonical}`)
          ? "calculated"
          : "no_range"
        : "unreadable";
  }

  // FINAL task-2 — detection-limit / qualitative DISPLAY. The printed form is the
  // plaintext value_text; the operator drives a reconstructed "<"/">" prefix if
  // value_text is somehow absent. An ordinary numeric leaves displayValue
  // undefined so the card renders `value` exactly as before.
  const isQualitative = (row.quality_flags ?? []).includes("qualitative");
  const op =
    row.value_operator === "lessThan" ? "<" : row.value_operator === "greaterThan" ? ">" : "";
  const vt = (row.value_text ?? "").trim();
  let displayValue: string | undefined;
  if (isQualitative) {
    displayValue = vt || undefined; // the qualitative word ("Non-Reactive")
  } else if (op) {
    displayValue = vt || (valueNumeric ? `${op}${rawVal}` : undefined); // "<0.005"
  }

  return {
    canonical,
    value: valueNumeric ? (rawVal as number) : 0,
    unit,
    refLow: row.ref_low ?? null,
    refHigh: row.ref_high ?? null,
    flag,
    rawName: row.raw_name ?? canonical,
    refSource: row.ref_source ?? "none",
    matched,
    hasRange,
    unparsedReason,
    refText: row.ref_text ?? null,
    displayValue,
    isQualitative,
    // NIGHT1B task-3 — carry the printed method through; trim, null when blank.
    method: row.method?.trim() ? row.method.trim() : null,
    labNote: row.lab_note?.trim() ? row.lab_note.trim() : null,
    ...((row.quality_flags ?? []).includes("range_from_table") ? { rangeFromTable: true } : {}),
    ...(middleBand ? { middleBand } : {}),
    ...(pageFromLocation(row.source_location) ? { page: pageFromLocation(row.source_location)! } : {}),
    ...(enteredByHand ? { enteredByHand } : {}),
  };
}

/**
 * Build the results view. `analysis` may be null (e.g. legacy row / parse
 * failure) — the deterministic parameter view still renders.
 */
export function buildResultsView(
  rows: DbReportParameter[],
  analysis: AnalysisOutput | null,
): ResultsView {
  const params = orderParameters((rows ?? []).map(toDisplay));
  const summary = computeSummary(params);
  const urgent = shouldLeadWithUrgent(summary, analysis?.urgentCare ?? false);

  const analysisByName: Record<string, AnalysisParam> = {};
  for (const p of analysis?.parameters ?? []) {
    if (p && typeof p.canonicalName === "string") analysisByName[p.canonicalName] = p;
  }

  return {
    params,
    summary,
    urgent,
    analysisByName,
    doctorQuestions: analysis?.doctorDiscussionPoints ?? [],
  };
}

/** The explanatory text for a parameter card (AI prose; never a flag/range). */
export function explanationFor(a: AnalysisParam | undefined): string {
  if (!a) return "";
  return a.whatYourValueMeans || a.explanation || a.whatItMeasures || "";
}

/**
 * The explanation text to show on a card's row-3 for ANY matched parameter that
 * carries analysis prose — INCLUDING in-range (normal) values (Phase 3). The card
 * previously read the explanation only for flagged rows, so an in-range parameter
 * like Platelet Count showed no explanation even though the model wrote one.
 * Returns "" for an unmatched row (no dictionary → no enrichment) or an unparsed
 * row (the chip already says "couldn't read"; never pair it with an explanation).
 */
export function cardExplanation(
  p: Pick<DisplayParam, "matched" | "flag">,
  a: AnalysisParam | undefined,
): string {
  if (!p.matched || p.flag === "unparsed") return "";
  return explanationFor(a);
}
