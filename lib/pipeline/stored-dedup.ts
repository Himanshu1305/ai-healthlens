/**
 * lib/pipeline/stored-dedup.ts — PURE planner for repairing reports that were
 * processed BEFORE the pipeline dedup (lib/pipeline/dedupe.ts) existed and so
 * still carry duplicate report_parameters rows.
 *
 * BUG 2: the extractor read the same parameter twice (page-1 summary + detailed
 * panel), and the older pipeline stored both. The Phase-1 backfill only fixed
 * flags — it never removed the extra rows. This planner decides, deterministically
 * and idempotently, which rows to DELETE and which surviving row to UPDATE with
 * merged fields.
 *
 * It does NOT fork the dedup rule: identity (dedupe.identityKey + dedupe.valueKey)
 * and winner-selection + field-merge (dedupe.dedupeMatches) are imported. The DB
 * row shape is adapted to ParameterMatch at the boundary here — the rule itself
 * is never reimplemented. Per the repair spec the final tiebreak is the earliest
 * created_at, so created_at is mapped onto ParameterMatch.sourceLocation (which
 * dedupe's morePreferred() breaks ties on, earliest-wins).
 */
import type { Flag, ParameterMatch } from "@/lib/types";
import { dedupeMatches, identityKey, valueKey } from "@/lib/pipeline/dedupe";

/** A stored report_parameters row (only the columns the repair reads). */
export interface StoredRow {
  id: string;
  report_id: string;
  parameter_id: string | null;
  raw_name: string | null;
  canonical_value: number | null;
  unit: string | null;
  ref_low: number | null;
  ref_high: number | null;
  ref_source: string | null;
  flag: string;
  extraction_confidence: number | null;
  source_location: string | null;
  quality_flags: string[] | null;
  created_at: string;
}

/** The columns a surviving (merged) row may need written back. */
export interface RowUpdateFields {
  unit?: string | null;
  ref_low?: number | null;
  ref_high?: number | null;
  ref_source?: string;
  flag?: Flag;
  quality_flags?: string[];
  extraction_confidence?: number;
}

export interface PlannedDelete {
  id: string;
  report_id: string;
  raw_name: string | null;
  keptId: string;
}

export interface PlannedUpdate {
  id: string;
  report_id: string;
  fields: RowUpdateFields;
}

export interface DedupePlan {
  scanned: number;
  reports: number;
  deletes: PlannedDelete[];
  updates: PlannedUpdate[];
  /** Per-report before/after row counts (only reports that had duplicates). */
  byReport: Record<string, { before: number; after: number; deleted: number }>;
}

type DbMatch = ParameterMatch & { __dbId: string };

/** Adapt a stored DB row to a ParameterMatch (the dedup rule's input shape). */
function toMatch(r: StoredRow): DbMatch {
  return {
    __dbId: r.id,
    parameterId: r.parameter_id,
    canonicalName: null,
    category: null,
    canonicalUnit: null,
    conversionFactor: null,
    canonicalValue: r.canonical_value,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    criticalLow: null, // not stored on report_parameters
    criticalHigh: null,
    refSource: r.ref_source ?? "none",
    flag: (r.flag ?? "unparsed") as Flag,
    matchMethod: r.parameter_id ? "exact" : "unmatched",
    rawName: r.raw_name ?? "",
    rawValue: "", // encrypted; never needed for identity/merge
    unit: r.unit ?? undefined,
    confidence: Number.isFinite(r.extraction_confidence as number)
      ? (r.extraction_confidence as number)
      : Number.NEGATIVE_INFINITY,
    // Repair spec: earliest created_at is the final tiebreak. dedupe's
    // morePreferred() breaks ties on sourceLocation (earlier string wins), so
    // map created_at here — a single source of truth for the rule.
    sourceLocation: r.created_at ?? "",
    qualityFlags: r.quality_flags ?? [],
  };
}

function sameArray(a: string[] | null | undefined, b: string[] | null | undefined): boolean {
  const x = a ?? [];
  const y = b ?? [];
  if (x.length !== y.length) return false;
  return x.every((v, i) => v === y[i]);
}

/** Fields on the merged winner that differ from the original DB winner row. */
function diffFields(orig: StoredRow, winner: DbMatch): RowUpdateFields {
  const out: RowUpdateFields = {};
  const winUnit = winner.unit ?? null;
  if (winUnit !== (orig.unit ?? null)) out.unit = winUnit;
  if ((winner.refLow ?? null) !== (orig.ref_low ?? null)) out.ref_low = winner.refLow;
  if ((winner.refHigh ?? null) !== (orig.ref_high ?? null)) out.ref_high = winner.refHigh;
  if (winner.refSource !== (orig.ref_source ?? "none")) out.ref_source = winner.refSource;
  if (winner.flag !== orig.flag) out.flag = winner.flag;
  if (!sameArray(winner.qualityFlags, orig.quality_flags)) out.quality_flags = winner.qualityFlags;
  const winConf = Number.isFinite(winner.confidence) ? winner.confidence : null;
  if (winConf !== null && winConf !== (orig.extraction_confidence ?? null))
    out.extraction_confidence = winConf;
  return out;
}

/**
 * Plan the repair. Groups strictly PER REPORT, then into identity+value buckets
 * using the imported dedup keys. Only buckets with more than one row produce
 * work — singletons are never touched, so a report with no duplicates is left
 * exactly as-is (in == out). Idempotent: re-planning the post-apply row set
 * yields empty deletes/updates.
 */
export function planStoredDedup(rows: StoredRow[]): DedupePlan {
  const byReport = new Map<string, StoredRow[]>();
  for (const r of rows ?? []) {
    const arr = byReport.get(r.report_id) ?? [];
    arr.push(r);
    byReport.set(r.report_id, arr);
  }

  const deletes: PlannedDelete[] = [];
  const updates: PlannedUpdate[] = [];
  const byReportCounts: DedupePlan["byReport"] = {};

  for (const [reportId, rrows] of byReport) {
    const buckets = new Map<string, DbMatch[]>();
    for (const r of rrows) {
      const m = toMatch(r);
      const key = `${identityKey(m)}|${valueKey(m.canonicalValue)}`;
      const arr = buckets.get(key) ?? [];
      arr.push(m);
      buckets.set(key, arr);
    }

    let deletedHere = 0;
    for (const group of buckets.values()) {
      if (group.length <= 1) continue; // singleton — untouched
      // dedupeMatches collapses a same-identity+value group to exactly one row,
      // choosing the more-complete winner and merging the loser's fields in.
      const merged = dedupeMatches(group) as DbMatch[];
      const winner = merged[0];
      const keepId = winner.__dbId;
      for (const m of group) {
        if (m.__dbId === keepId) continue;
        deletes.push({ id: m.__dbId, report_id: reportId, raw_name: m.rawName, keptId: keepId });
        deletedHere++;
      }
      const origWinner = rrows.find((r) => r.id === keepId)!;
      const fields = diffFields(origWinner, winner);
      if (Object.keys(fields).length > 0) updates.push({ id: keepId, report_id: reportId, fields });
    }

    if (deletedHere > 0) {
      byReportCounts[reportId] = {
        before: rrows.length,
        after: rrows.length - deletedHere,
        deleted: deletedHere,
      };
    }
  }

  return {
    scanned: (rows ?? []).length,
    reports: byReport.size,
    deletes,
    updates,
    byReport: byReportCounts,
  };
}
