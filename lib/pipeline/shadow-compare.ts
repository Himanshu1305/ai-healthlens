/**
 * 1 Jan 2027 — SHADOW TEST of the free (code-only) reader.
 *
 * On every text PDF the AI reads, the free regex reader also runs (a few ms, no
 * cost) and its rows are compared with the AI's. Nothing a user sees changes:
 * the comparison is only stored on the report, so after a few weeks we know, per
 * lab, whether the free reader matches the AI closely enough to skip the AI.
 *
 * Stored: counts, the lab's name (from the report header), and the TEST NAMES that
 * differed — never values, never any patient detail.
 */
import type { CandidateRow } from "@/lib/types";

export interface ShadowCompare {
  v: 1;
  lab: string | null;
  aiRows: number;
  freeRows: number;
  /** same test found by both, same value */
  matched: number;
  /** same test, different value (the AI is taken as right) */
  valueDiff: number;
  /** same test and value, but unit or range differs */
  rangeOrUnitDiff: number;
  /** tests the AI read that the free reader missed */
  missed: number;
  /** tests the free reader "found" that the AI did not (possible junk rows) */
  extra: number;
  /** share of AI tests the free reader got fully right, 0–1 */
  agreement: number;
  diffNames: string[];
  ms: number;
}

const LABS: Array<[RegExp, string]> = [
  [/tata\s*1\s*mg/i, "Tata 1mg"],
  [/thyrocare/i, "Thyrocare"],
  [/dr\.?\s*lal\s*path\s*labs/i, "Dr Lal PathLabs"],
  [/metropolis/i, "Metropolis"],
  [/redcliffe/i, "Redcliffe"],
  [/apollo\s*(diagnostics|hospitals?|24\|7)?/i, "Apollo"],
  [/\bsrl\b|agilus/i, "Agilus (SRL)"],
  [/orange\s*health/i, "Orange Health"],
  [/healthians/i, "Healthians"],
  [/neuberg/i, "Neuberg"],
  [/vijaya\s*diagnostic/i, "Vijaya Diagnostic"],
  [/max\s*(lab|healthcare)/i, "Max Lab"],
  [/pharmeasy/i, "PharmEasy"],
  [/quest\s*diagnostics/i, "Quest"],
  [/labcorp/i, "Labcorp"],
];

/** The lab's name from the first part of the report, or null. */
export function detectLab(text: string): string | null {
  const head = (text ?? "").slice(0, 4000);
  for (const [re, name] of LABS) if (re.test(head)) return name;
  return null;
}

const key = (s: string) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const num = (s: string | undefined) => {
  const n = Number(String(s ?? "").replace(/,/g, "").replace(/^[<>≤≥=]+/, ""));
  return Number.isFinite(n) ? n : null;
};
const sameNum = (a: number | null | undefined, b: number | null | undefined) =>
  (a == null && b == null) || (a != null && b != null && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)));
const unitKey = (u: string | undefined) => (u ?? "").toLowerCase().replace(/[\s.]/g, "").replace(/[µμ]/g, "u");

export function compareReaders(ai: CandidateRow[], free: CandidateRow[], text: string, ms: number): ShadowCompare {
  const freeByKey = new Map<string, CandidateRow>();
  for (const r of free) if (!freeByKey.has(key(r.rawName))) freeByKey.set(key(r.rawName), r);
  const used = new Set<string>();
  let matched = 0, valueDiff = 0, rangeOrUnitDiff = 0, missed = 0;
  const diffNames: string[] = [];
  for (const a of ai) {
    const k = key(a.rawName);
    const f = freeByKey.get(k);
    if (!f) {
      missed++;
      diffNames.push(a.rawName);
      continue;
    }
    used.add(k);
    const av = num(a.rawValue), fv = num(f.rawValue);
    const valueSame = av != null ? sameNum(av, fv) : key(a.rawValue) === key(f.rawValue);
    if (!valueSame) {
      valueDiff++;
      diffNames.push(a.rawName);
      continue;
    }
    const rangeSame =
      sameNum(a.printedRangeLow ?? null, f.printedRangeLow ?? null) &&
      sameNum(a.printedRangeHigh ?? null, f.printedRangeHigh ?? null) &&
      unitKey(a.unit) === unitKey(f.unit);
    if (rangeSame) matched++;
    else {
      rangeOrUnitDiff++;
      diffNames.push(a.rawName);
    }
  }
  const extra = [...freeByKey.keys()].filter((k) => !used.has(k)).length;
  return {
    v: 1,
    lab: detectLab(text),
    aiRows: ai.length,
    freeRows: free.length,
    matched,
    valueDiff,
    rangeOrUnitDiff,
    missed,
    extra,
    agreement: ai.length ? Math.round((matched / ai.length) * 1000) / 1000 : 0,
    diffNames: diffNames.slice(0, 40).map((n) => n.slice(0, 60)),
    ms,
  };
}
