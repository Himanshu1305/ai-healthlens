/**
 * lib/pipeline/dedupe.ts — collapse duplicate parameter rows before storage.
 *
 * BUG 2: the extractor reads the same result twice — once from the page-1 summary
 * table (with a unit) and again from the detailed panel page later in the PDF
 * (often with `missing_unit`). Without dedup the DB stores the same parameter
 * twice, the summary arithmetic double-counts, and the card renders twice.
 *
 * Two rows are duplicates when they share the same normalised parameter IDENTITY
 * AND the same canonical value:
 *   - identity is the `parameterId` when the row matched the dictionary,
 *     otherwise the normalised `rawName` (lowercase, punctuation stripped,
 *     whitespace collapsed).
 *   - a MATCHED and an UNMATCHED row never share an identity, so a genuine repeat
 *     test on the same report (different value) is always kept.
 *
 * The surviving row is the MORE COMPLETE one (unit > range > confidence > earlier
 * source), and we MERGE rather than discard: a copy that has the unit and a copy
 * that has the range combine into one row that keeps both. The flag is then
 * recomputed from the merged range via the same frozen flagging path, so the
 * stored flag always matches the stored range. Pure, deterministic, idempotent.
 */
import type { ParameterMatch } from "@/lib/types";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";

function normIdentityName(raw: string | null | undefined): string {
  return (raw ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Same-report identity: dictionary id when matched, else the normalised name. */
export function identityKey(m: ParameterMatch): string {
  if (m.parameterId) return `pid:${m.parameterId}`;
  return `raw:${normIdentityName(m.rawName)}`;
}

/** Value bucket key — rounded to absorb float noise; nulls never collapse. */
export function valueKey(v: number | null): string {
  return v !== null && Number.isFinite(v) ? v.toFixed(6) : "null";
}

function hasUnit(m: ParameterMatch): boolean {
  return !!(m.unit && String(m.unit).trim());
}
function hasRange(m: ParameterMatch): boolean {
  return m.refLow !== null || m.refHigh !== null;
}
function conf(m: ParameterMatch): number {
  return Number.isFinite(m.confidence) ? m.confidence : Number.NEGATIVE_INFINITY;
}

/**
 * Is `cand` a MORE complete row than the current `best`? Preference order:
 *   1. has a unit over missing unit
 *   2. has a reference range over missing range
 *   3. higher extraction confidence
 *   4. earlier source_location (the summary table is usually cleaner)
 */
function morePreferred(cand: ParameterMatch, best: ParameterMatch): boolean {
  if (hasUnit(cand) !== hasUnit(best)) return hasUnit(cand);
  if (hasRange(cand) !== hasRange(best)) return hasRange(cand);
  if (conf(cand) !== conf(best)) return conf(cand) > conf(best);
  const cs = cand.sourceLocation ?? "";
  const bs = best.sourceLocation ?? "";
  if (cs !== bs) return cs < bs;
  return false; // fully equal — keep the earlier-seen row
}

/** Fold `other`'s fields into `winner` where the winner is missing them. */
function mergeInto(winner: ParameterMatch, other: ParameterMatch): ParameterMatch {
  const m = { ...winner };
  if (!hasUnit(m) && hasUnit(other)) {
    m.unit = other.unit;
    if (!m.canonicalUnit && other.canonicalUnit) m.canonicalUnit = other.canonicalUnit;
    if (m.conversionFactor === null && other.conversionFactor !== null) {
      m.conversionFactor = other.conversionFactor;
    }
  }
  if (!hasRange(m) && hasRange(other)) {
    m.refLow = other.refLow;
    m.refHigh = other.refHigh;
    m.criticalLow = other.criticalLow;
    m.criticalHigh = other.criticalHigh;
    m.refSource = other.refSource;
  }
  // Preserve the higher extraction confidence.
  if (conf(other) > conf(m)) m.confidence = other.confidence;
  // Drop now-stale quality flags that the merge resolved.
  if (Array.isArray(m.qualityFlags) && m.qualityFlags.length) {
    m.qualityFlags = m.qualityFlags.filter(
      (q) => !(q === "missing_unit" && hasUnit(m)) && !(q === "missing_range" && hasRange(m)),
    );
  }
  return m;
}

/**
 * Deduplicate canonicalized rows. Order-preserving (first appearance wins its
 * slot), deterministic, and idempotent — running it on its own output is a no-op.
 */
export function dedupeMatches(matches: ParameterMatch[]): ParameterMatch[] {
  const order: string[] = [];
  const buckets = new Map<string, ParameterMatch>();

  for (const row of matches ?? []) {
    if (!row) continue;
    const key = `${identityKey(row)}|${valueKey(row.canonicalValue)}`;
    const existing = buckets.get(key);
    if (!existing) {
      order.push(key);
      buckets.set(key, { ...row });
      continue;
    }
    // Choose the more complete row as the base, then fold in the other's fields.
    const winner = morePreferred(row, existing) ? { ...row } : existing;
    const loser = winner === existing ? row : existing;
    buckets.set(key, mergeInto(winner, loser));
  }

  return order.map((key) => {
    const m = buckets.get(key)!;
    // Recompute the flag from the (possibly merged) range so the stored flag and
    // range never disagree. Frozen flagging path; a no-op for un-merged rows.
    m.flag = flagFromBounds(m.canonicalValue, m.refLow, m.refHigh, m.criticalLow, m.criticalHigh);
    return m;
  });
}
