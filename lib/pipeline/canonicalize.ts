/**
 * lib/pipeline/canonicalize.ts — CandidateRow[] → ParameterMatch[].
 *
 * Matches raw parameter names against the DB dictionary via a match ladder
 * (exact canonical/synonym → fuzzy Levenshtein ≤ 2 → unmatched), attaches
 * region-aware reference ranges and unit conversions, and applies the frozen
 * deterministic flagging. The AI NEVER determines a flag or a range — only this
 * module (and the printed range) does.
 */
import { criticalLimitFor } from "@/lib/pipeline/critical-limits";
import { distance } from "fastest-levenshtein";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CandidateRow, ParameterMatch, Flag } from "@/lib/types";
import { computeFlag } from "@/lib/pipeline/flagging";
import { flagFromWords } from "@/lib/pipeline/word-flag";
import { parseNumeric } from "@/lib/pipeline/extract";
import { resolveAlias } from "@/lib/parameters/aliases";
import { nameCandidates } from "@/lib/parameters/name-candidates";
import type { NameResolver } from "@/lib/parameters/ai-resolve";

export type Region = "IN" | "GLOBAL";

const FUZZY_MAX_DISTANCE = 2;
const FUZZY_MIN_LEN = 4;

function normalize(raw: string): string {
  return (raw ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function eqUnit(a?: string | null, b?: string | null): boolean {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number.parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
}

/**
 * Compute a flag from a numeric value and a (possibly one-sided) reference range.
 *
 * THE PRODUCT PRINCIPLE: the lab's own printed range is the authoritative
 * comparison. A flag MUST be computed whenever the value is numeric AND at least
 * one usable bound exists — dictionary matching is enrichment, NEVER a
 * precondition for flagging.
 *
 * This wrapper reimplements NONE of the threshold/borderline/critical logic — the
 * FROZEN `computeFlag` does all comparison. It only (a) decides whether a usable
 * range exists and (b) adapts a one-sided range so `computeFlag` (which requires
 * two finite bounds) can consume it, by filling the absent bound with a finite
 * sentinel the value can never fall outside of. That sentinel only makes the
 * absent side un-triggerable; the printed side is evaluated by `computeFlag`
 * exactly as authored, borderline margins and all.
 *
 * `unparsed` is reserved for exactly two cases:
 *   1. the value is not a finite number, or
 *   2. no usable range exists — both bounds null, OR the `0/0` parsing artefact.
 */
export function flagFromBounds(
  value: number | null,
  refLow: number | null,
  refHigh: number | null,
  criticalLow: number | null = null,
  criticalHigh: number | null = null,
): Flag {
  if (value === null || !Number.isFinite(value)) return "unparsed";
  const hasLow = refLow !== null && Number.isFinite(refLow);
  const hasHigh = refHigh !== null && Number.isFinite(refHigh);
  // No usable range at all → cannot compare against anything.
  if (!hasLow && !hasHigh) return "unparsed";
  // The `0/0` parsing artefact (both bounds zero) is not a real range — a lower
  // and upper bound of zero can never bracket a lab value meaningfully.
  if ((refLow ?? 0) === 0 && (refHigh ?? 0) === 0) return "unparsed";
  // Fill an absent bound with a finite value the reading can never be outside of,
  // so `computeFlag` evaluates ONLY the bound the lab actually printed.
  const lo = hasLow ? (refLow as number) : Math.min(value, refHigh as number);
  const hi = hasHigh ? (refHigh as number) : Math.max(value, refLow as number);
  return computeFlag(
    value,
    lo,
    hi,
    criticalLow ?? undefined,
    criticalHigh ?? undefined,
  );
}

interface DictParam {
  id: string;
  canonicalName: string; // display_name
  category: string | null;
  canonicalUnit: string | null;
}

interface RefRange {
  parameter_id: string;
  source: string;
  sex?: string | null;
  low?: number | null;
  high?: number | null;
  critical_low?: number | null;
  critical_high?: number | null;
  verified?: boolean | null;
}

interface UnitConversion {
  parameter_id: string;
  from_unit: string;
  to_unit: string;
  factor: number;
}

/** Region-aware source preference for choosing a reference range. */
function pickRange(ranges: RefRange[], region: Region): RefRange | null {
  if (!ranges.length) return null;
  const order =
    region === "IN"
      ? ["icmr", "who", "us", "printed_range"]
      : ["who", "us", "icmr", "printed_range"];
  const rank = (src: string) => {
    const i = order.indexOf((src ?? "").toLowerCase());
    return i < 0 ? order.length : i;
  };
  return [...ranges].sort((a, b) => {
    const d = rank(a.source) - rank(b.source);
    if (d !== 0) return d;
    // Prefer verified, then sex-agnostic ranges.
    return Number(!!b.verified) - Number(!!a.verified);
  })[0];
}

async function selectAll<T>(
  supabase: SupabaseClient,
  table: string,
  columns: string,
): Promise<T[]> {
  const { data, error } = await supabase.from(table).select(columns);
  if (error) {
    console.error(`[canonicalize] load ${table} failed: ${error.message}`);
    return [];
  }
  return (data ?? []) as T[];
}

/**
 * Canonicalize candidate rows against the dictionary. `region` steers which
 * reference-range source is preferred (IN → ICMR-first; GLOBAL → WHO-first).
 */
export async function canonicalizeRows(
  rows: CandidateRow[],
  supabase: SupabaseClient,
  region: Region = "GLOBAL",
  opts: { resolver?: NameResolver; criticalLimits?: boolean } = {},
): Promise<ParameterMatch[]> {
  const params = await selectAll<{
    id: string;
    canonical_name: string;
    display_name: string;
    category: string | null;
    canonical_unit: string | null;
  }>(supabase, "parameters", "id, canonical_name, display_name, category, canonical_unit");

  const synonyms = await selectAll<{ parameter_id: string; synonym: string }>(
    supabase,
    "parameter_synonyms",
    "parameter_id, synonym",
  );
  // NOTE: reference/conversion tables are tiny today; select-all + JS filter is
  // fine and keeps the query surface trivial to mock. Add `.in()` when they grow.
  const refRanges = await selectAll<RefRange>(supabase, "reference_ranges", "*");
  const conversions = await selectAll<UnitConversion>(supabase, "unit_conversions", "*");

  const paramById = new Map<string, DictParam>();
  const canonicalKeys = new Map<string, string>(); // normalized → paramId
  const synonymKeys = new Map<string, string>();
  for (const p of params) {
    paramById.set(p.id, {
      id: p.id,
      canonicalName: p.display_name ?? p.canonical_name,
      category: p.category ?? null,
      canonicalUnit: p.canonical_unit ?? null,
    });
    for (const key of [normalize(p.canonical_name), normalize(p.display_name)]) {
      if (key) canonicalKeys.set(key, p.id);
    }
  }
  for (const s of synonyms) {
    const key = normalize(s.synonym);
    if (key && !synonymKeys.has(key)) synonymKeys.set(key, s.parameter_id);
  }

  const rangesByParam = new Map<string, RefRange[]>();
  for (const r of refRanges) {
    const arr = rangesByParam.get(r.parameter_id) ?? [];
    arr.push(r);
    rangesByParam.set(r.parameter_id, arr);
  }
  const convByParam = new Map<string, UnitConversion[]>();
  for (const c of conversions) {
    const arr = convByParam.get(c.parameter_id) ?? [];
    arr.push(c);
    convByParam.set(c.parameter_id, arr);
  }

  // Fuzzy candidate keys (length-guarded to avoid spurious short-token matches).
  const fuzzyKeys: Array<{ key: string; paramId: string }> = [];
  for (const [key, paramId] of canonicalKeys) if (key.length >= FUZZY_MIN_LEN) fuzzyKeys.push({ key, paramId });
  for (const [key, paramId] of synonymKeys) if (key.length >= FUZZY_MIN_LEN) fuzzyKeys.push({ key, paramId });

  /** Exact canonical/display → curated alias → synonym, for ONE string. */
  const lookup = (s: string): { id: string; how: ParameterMatch["matchMethod"] } | null => {
    const n = normalize(s);
    if (!n) return null;
    if (canonicalKeys.has(n)) return { id: canonicalKeys.get(n)!, how: "exact" };
    const aliasCanonical = resolveAlias(s);
    const aliasKey = aliasCanonical ? normalize(aliasCanonical) : null;
    if (aliasKey && canonicalKeys.has(aliasKey)) return { id: canonicalKeys.get(aliasKey)!, how: "alias" };
    if (synonymKeys.has(n)) return { id: synonymKeys.get(n)!, how: "synonym" };
    return null;
  };

  /**
   * The full deterministic ladder for one printed name. Whole-name candidates
   * first (one hit is enough); then name PARTS, accepted only when every part
   * that resolves agrees on the same parameter ("PCV / HCT" yes, "Fe/TIBC" no);
   * then fuzzy on the cleaned whole name. BUN stays unaliased (≠ Urea).
   */
  const resolveName = (raw: string): { id: string; how: ParameterMatch["matchMethod"] } | null => {
    const { primary, parts, splitParts } = nameCandidates(raw);
    for (const c of primary) {
      const hit = lookup(c);
      if (hit) return hit;
    }
    const partHits = parts.map(lookup).filter((h): h is NonNullable<typeof h> => !!h);
    if (partHits.length > 0 && partHits.every((h) => h.id === partHits[0].id)) {
      return { id: partHits[0].id, how: "alias" };
    }
    if (splitParts.length >= 2) {
      const sides = splitParts.map(lookup);
      if (sides.every((h) => h && h.id === sides[0]!.id)) return { id: sides[0]!.id, how: "alias" };
    }
    const norm = normalize(primary[1] ?? raw);
    if (norm.length >= FUZZY_MIN_LEN) {
      let best: { paramId: string; d: number } | null = null;
      // Edit distance must be small RELATIVE to the name: 1 typo needs ≥ 5 chars,
      // 2 typos need ≥ 9 — so "APTT" can never fuzz into "OGTT".
      const maxD = norm.length >= 9 ? FUZZY_MAX_DISTANCE : norm.length >= 5 ? 1 : 0;
      for (const { key, paramId: pid } of fuzzyKeys) {
        if (maxD === 0) break;
        if (Math.abs(key.length - norm.length) > maxD) continue;
        const d = distance(norm, key);
        if (d <= maxD && (!best || d < best.d)) best = { paramId: pid, d };
      }
      if (best) return { id: best.paramId, how: "fuzzy" };
    }
    return null;
  };

  // First pass: deterministic. Names still unknown go, once, to the optional AI
  // resolver (cached, constrained to our own dictionary; see ai-resolve.ts).
  const resolved = new Map<string, { id: string; how: ParameterMatch["matchMethod"] } | null>();
  for (const row of rows) {
    const name = row?.rawName?.trim();
    if (name && !resolved.has(name)) resolved.set(name, resolveName(name));
  }
  const unknown = [...resolved.entries()].filter(([, v]) => !v).map(([k]) => k);
  if (unknown.length > 0 && opts.resolver) {
    try {
      const dict = params.map((p) => ({ canonical_name: p.canonical_name, display_name: p.display_name }));
      const ai = await opts.resolver(unknown, dict);
      const idByCanonical = new Map(params.map((p) => [p.canonical_name, p.id]));
      for (const name of unknown) {
        const canon = ai.get(name);
        const id = canon ? idByCanonical.get(canon) : undefined;
        if (id) resolved.set(name, { id, how: "ai" });
      }
    } catch {
      // Resolver is enrichment only — any failure leaves the rows unmatched.
    }
  }

  const matches: ParameterMatch[] = [];

  for (const row of rows) {
    if (!row?.rawName?.trim()) continue; // empty name → dropped
    const hit = resolved.get(row.rawName.trim()) ?? null;
    const paramId: string | null = hit?.id ?? null;
    const matchMethod: ParameterMatch["matchMethod"] = hit?.how ?? "unmatched";

    const printedValue = parseNumeric(row.rawValue);
    const printedLow = Number.isFinite(row.printedRangeLow as number)
      ? (row.printedRangeLow as number)
      : null;
    const printedHigh = Number.isFinite(row.printedRangeHigh as number)
      ? (row.printedRangeHigh as number)
      : null;

    if (!paramId) {
      // Unmatched: keep the raw name + the lab's own printed range. The flag is
      // STILL computed from that printed range — dictionary matching is enrichment
      // (parameter page, direction chip, related tests), never a precondition for
      // flagging. Only enrichment is unavailable here, not the flag.
      matches.push({
        ...row,
        parameterId: null,
        canonicalName: null,
        category: null,
        canonicalUnit: null,
        conversionFactor: null,
        canonicalValue: printedValue,
        refLow: printedLow,
        refHigh: printedHigh,
        criticalLow: null,
        criticalHigh: null,
        refSource: printedLow !== null || printedHigh !== null ? "printed_range" : "none",
        flag:
          printedValue === null
            ? flagFromWords(row.rawValue, row.printedRangeText)
            : flagFromBounds(printedValue, printedLow, printedHigh),
        matchMethod: "unmatched",
      });
      continue;
    }

    const param = paramById.get(paramId)!;

    // Unit conversion (printed unit → canonical unit) when a factor exists.
    let conversionFactor: number | null = null;
    let canonicalValue = printedValue;
    const rowUnit = (row.unit ?? "").trim();
    if (rowUnit && param.canonicalUnit && !eqUnit(rowUnit, param.canonicalUnit)) {
      const conv = (convByParam.get(paramId) ?? []).find(
        (c) => eqUnit(c.from_unit, rowUnit) && eqUnit(c.to_unit, param.canonicalUnit),
      );
      if (conv && printedValue !== null) {
        conversionFactor = Number(conv.factor);
        canonicalValue = printedValue * conversionFactor;
      }
    }

    const chosen = pickRange(rangesByParam.get(paramId) ?? [], region);
    let refLow: number | null;
    let refHigh: number | null;
    let criticalLow: number | null = null;
    let criticalHigh: number | null = null;
    let refSource: string;

    const aiMatched = matchMethod === "ai";
    if (aiMatched && (printedLow !== null || printedHigh !== null)) {
      // An AI-resolved name is trusted for enrichment (guide page, explanation),
      // not for the range: the lab's own printed range keeps deciding the flag.
      refLow = printedLow;
      refHigh = printedHigh;
      refSource = "printed_range";
    } else if (chosen) {
      refLow = num(chosen.low);
      refHigh = num(chosen.high);
      criticalLow = num(chosen.critical_low);
      criticalHigh = num(chosen.critical_high);
      refSource = chosen.source;
    } else if (printedLow !== null || printedHigh !== null) {
      refLow = printedLow;
      refHigh = printedHigh;
      refSource = "printed_range";
    } else {
      refLow = null;
      refHigh = null;
      refSource = "none";
    }

    // Jan 2027 — "get help now" danger limits, applied ON TOP of whichever range
    // decides normal/high/low (never replacing the lab's printed range). Only
    // when switched on (doctor-reviewed) and only in a unit we recognise.
    if (opts.criticalLimits && criticalLow === null && criticalHigh === null && printedValue !== null) {
      const lim = criticalLimitFor(param.canonicalName, row.unit);
      if (lim) {
        criticalLow = lim.low;
        criticalHigh = lim.high;
      }
    }

    // Same rule as the unmatched branch: flag from whatever usable range we have
    // (dictionary-sourced or printed), including one-sided ranges. Identical
    // inputs produce an identical flag whether or not the row matched the dict.
    // 1 Jan 2027 — a WORD result ("Trace" vs "Absent") is compared word to word
    // against the lab's printed expected result; numbers go to the frozen flagger.
    const flag: Flag =
      printedValue === null
        ? flagFromWords(row.rawValue, row.printedRangeText)
        : flagFromBounds(canonicalValue, refLow, refHigh, criticalLow, criticalHigh);

    matches.push({
      ...row,
      parameterId: paramId,
      canonicalName: param.canonicalName,
      category: param.category,
      canonicalUnit: param.canonicalUnit,
      conversionFactor,
      canonicalValue,
      refLow,
      refHigh,
      criticalLow,
      criticalHigh,
      refSource,
      flag,
      matchMethod,
    });
  }

  return matches;
}
