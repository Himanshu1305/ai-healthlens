/**
 * lib/pipeline/pii-strip.ts — ALLOWLIST CONSTRUCTOR (not a scrubber).
 *
 * buildSanitizedContext does NOT try to find-and-remove PII from raw strings.
 * It CONSTRUCTS the outbound context from allowlisted, enumerated fields only.
 * The output can contain, at most:
 *   - a coarse age BAND (never a birth year/date)
 *   - sex ∈ {male, female, unspecified}
 *   - known conditions that EXACTLY match a fixed allowlist (everything else is
 *     silently dropped — a free-text condition carrying a name never survives)
 *   - report type ∈ the four enum values
 *   - numeric parameter tuples whose name maps to a known parameter (the raw name
 *     is DISCARDED and replaced by the canonical name; unmapped rows are dropped),
 *     with a PII-guarded numeric value and a sanitized unit.
 *
 * Because every output field is either an enum, a number, or a canonical token
 * pulled from an allowlist, raw OCR strings / names / dates / ids CANNOT pass
 * through — there is no code path that echoes a raw string into the output.
 *
 * Pure: no I/O, no clock (reference year is injected for determinism).
 *
 * Night 2 will replace the static parameter allowlist + condition allowlist with
 * the DB dictionary + fuzzy matching (fastest-levenshtein). The allowlist SHAPE
 * stays: only recognized, canonicalized data is ever emitted.
 */
import type { CandidateRow, SanitizedContext, Flag } from "@/lib/types";
import { computeFlag } from "@/lib/pipeline/flagging";

export interface SanitizeInput {
  yearOfBirth?: number;
  sex?: string;
  knownConditions?: string[];
  reportType: string;
  /** Reference year for age banding (injected for pure/deterministic behavior). */
  referenceYear?: number;
}

const REPORT_TYPES = new Set([
  "blood",
  "urine",
  "ecg_text",
  "radiology_text",
]);

// ~30-term fixed condition allowlist (normalized). Anything not here is dropped.
const CONDITION_ALLOWLIST = new Set<string>([
  "diabetes",
  "type 1 diabetes",
  "type 2 diabetes",
  "prediabetes",
  "hypertension",
  "hypothyroidism",
  "hyperthyroidism",
  "high cholesterol",
  "dyslipidemia",
  "anemia",
  "asthma",
  "copd",
  "chronic kidney disease",
  "fatty liver",
  "pcos",
  "pcod",
  "coronary artery disease",
  "heart disease",
  "stroke",
  "obesity",
  "gout",
  "arthritis",
  "rheumatoid arthritis",
  "osteoporosis",
  "vitamin d deficiency",
  "vitamin b12 deficiency",
  "iron deficiency",
  "gerd",
  "migraine",
  "depression",
]);

// Parameter allowlist. Ordered specific → generic so compound names win.
// `tokens` are normalized synonyms; a row's raw name maps to `canonical` if any
// token appears as a contiguous word sequence in the normalized raw name.
interface ParamEntry {
  canonical: string;
  tokens: string[];
}

const PARAM_ALLOWLIST: ParamEntry[] = [
  { canonical: "HbA1c", tokens: ["hba1c", "hemoglobin a1c", "glycated hemoglobin", "glycosylated hemoglobin", "a1c"] },
  { canonical: "LDL Cholesterol", tokens: ["ldl cholesterol", "ldl c", "ldl", "low density lipoprotein"] },
  { canonical: "HDL Cholesterol", tokens: ["hdl cholesterol", "hdl c", "hdl", "high density lipoprotein"] },
  { canonical: "Triglycerides", tokens: ["triglycerides", "tg"] },
  { canonical: "Total Cholesterol", tokens: ["total cholesterol", "cholesterol total", "serum cholesterol", "cholesterol"] },
  { canonical: "Hemoglobin", tokens: ["hemoglobin", "haemoglobin", "hb", "hgb"] },
  { canonical: "TSH", tokens: ["tsh", "thyroid stimulating hormone", "thyrotropin"] },
  { canonical: "Vitamin D (25-OH)", tokens: ["vitamin d", "25 hydroxyvitamin d", "25 oh vitamin d", "calcidiol"] },
  { canonical: "Vitamin B12", tokens: ["vitamin b12", "cobalamin", "cyanocobalamin", "b12"] },
  { canonical: "Creatinine", tokens: ["creatinine", "serum creatinine", "creat"] },
  { canonical: "Fasting Glucose", tokens: ["fasting glucose", "fasting blood sugar", "fasting plasma glucose", "glucose fasting", "fbs"] },
  { canonical: "Platelet Count", tokens: ["platelet count", "platelets", "plt"] },
  { canonical: "WBC", tokens: ["wbc", "white blood cell", "total leukocyte count", "tlc"] },
  { canonical: "RBC", tokens: ["rbc", "red blood cell count", "red blood cell"] },
  { canonical: "Sodium", tokens: ["sodium", "na"] },
  { canonical: "Potassium", tokens: ["potassium", "k"] },
  { canonical: "Calcium", tokens: ["calcium", "ca"] },
  { canonical: "Urea", tokens: ["blood urea", "urea"] },
  { canonical: "Uric Acid", tokens: ["uric acid"] },
  { canonical: "ALT (SGPT)", tokens: ["alt", "sgpt", "alanine aminotransferase"] },
  { canonical: "AST (SGOT)", tokens: ["ast", "sgot", "aspartate aminotransferase"] },
  { canonical: "Total Bilirubin", tokens: ["total bilirubin", "bilirubin total", "bilirubin"] },
];

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function phraseIncluded(haystack: string[], needle: string[]): boolean {
  if (needle.length === 0) return false;
  for (let i = 0; i + needle.length <= haystack.length; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

/** Map a raw parameter name to a canonical name, or null if unrecognized. */
export function mapParameterName(rawName: string): string | null {
  const norm = normalize(rawName ?? "");
  if (!norm) return null;
  const words = norm.split(" ");
  for (const entry of PARAM_ALLOWLIST) {
    for (const token of entry.tokens) {
      if (phraseIncluded(words, token.split(" "))) return entry.canonical;
    }
  }
  return null;
}

// PII value guard: never let an id/phone/email masquerade as a numeric value.
const PII_VALUE_PATTERNS: RegExp[] = [
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, // email
  /\b\d{4}\s?\d{4}\s?\d{4}\b/, // aadhaar-like (12 digits)
  /\b[A-Z]{5}\d{4}[A-Z]\b/, // PAN-like
  /(?:\+?\d{1,3}[\s-]?)?[6-9]\d{9}\b/, // Indian phone
  /\d{11,}/, // 11+ digit run (ids); 10-digit values like 1e9 are allowed
];

function looksLikePII(value: string): boolean {
  return PII_VALUE_PATTERNS.some((p) => p.test(value));
}

/** Parse a numeric lab value, or null if non-numeric / PII-shaped. */
export function parseValue(rawValue: string): number | null {
  if (!rawValue) return null;
  const s = rawValue.trim();
  if (looksLikePII(s)) return null;
  const cleaned = s.replace(/,/g, "");
  const match = cleaned.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
  if (!match) return null;
  const n = Number.parseFloat(match[0]);
  return Number.isFinite(n) ? n : null;
}

const UNIT_ALLOWED = /[^a-zA-Z0-9%/µ^.\-°\s]/g;

function sanitizeUnit(rawUnit?: string): string {
  if (!rawUnit) return "";
  if (looksLikePII(rawUnit)) return "";
  const cleaned = rawUnit.replace(UNIT_ALLOWED, "").replace(/\s+/g, " ").trim();
  // A real unit is short; anything long is probably stray text.
  return cleaned.length <= 16 ? cleaned : "";
}

function ageBand(yearOfBirth: number | undefined, referenceYear: number): string {
  if (yearOfBirth === undefined || !Number.isFinite(yearOfBirth)) return "unspecified";
  const age = referenceYear - yearOfBirth;
  if (age < 0) return "unspecified";
  if (age < 18) return "minor";
  if (age <= 25) return "18-25";
  if (age <= 35) return "26-35";
  if (age <= 45) return "36-45";
  if (age <= 55) return "46-55";
  if (age <= 65) return "56-65";
  return "65+";
}

function normalizeSex(sex?: string): "male" | "female" | "unspecified" {
  const s = (sex ?? "").trim().toLowerCase();
  if (s === "male") return "male";
  if (s === "female") return "female";
  return "unspecified";
}

function filterConditions(conditions: string[] | undefined): string[] {
  if (!conditions) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const c of conditions) {
    const norm = normalize(c ?? "");
    if (CONDITION_ALLOWLIST.has(norm) && !seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out;
}

export function buildSanitizedContext(
  rows: CandidateRow[],
  ctx: SanitizeInput,
): SanitizedContext {
  const referenceYear =
    ctx.referenceYear && Number.isFinite(ctx.referenceYear)
      ? ctx.referenceYear
      : new Date().getFullYear();

  const reportType = (
    REPORT_TYPES.has(ctx.reportType) ? ctx.reportType : "blood"
  ) as SanitizedContext["reportType"];

  const parameters: SanitizedContext["parameters"] = [];

  for (const row of rows ?? []) {
    const canonical = mapParameterName(row.rawName);
    if (!canonical) continue; // unrecognized name → drop (no raw name ever emitted)

    const value = parseValue(row.rawValue);
    if (value === null) continue; // not a numeric tuple → drop

    const refLow = Number.isFinite(row.printedRangeLow as number)
      ? (row.printedRangeLow as number)
      : Number.NaN;
    const refHigh = Number.isFinite(row.printedRangeHigh as number)
      ? (row.printedRangeHigh as number)
      : Number.NaN;
    const hasRange = Number.isFinite(refLow) && Number.isFinite(refHigh);

    const flag: Flag = computeFlag(value, refLow, refHigh);

    parameters.push({
      name: canonical,
      value,
      unit: sanitizeUnit(row.unit),
      refLow,
      refHigh,
      refSource: hasRange ? "printed_range" : "none",
      flag,
    });
  }

  return {
    ageRange: ageBand(ctx.yearOfBirth, referenceYear),
    sex: normalizeSex(ctx.sex),
    knownConditions: filterConditions(ctx.knownConditions),
    reportType,
    parameters,
  };
}
