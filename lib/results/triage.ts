/**
 * lib/results/triage.ts — triage the parameters by ATTENTION, not by panel
 * (Phase 4). This is where the research pays off: out-of-range results are shown
 * fully expanded (visual-search efficiency), within-range results collapse behind
 * an informative panel header, and a CRITICAL result is separated so it can be
 * rendered above everything, ungated and un-collapsed (S1).
 *
 * Pure + generic (works on any {canonical, flag} shape) so vitest proves the
 * bucketing directly; the page passes a panel resolver (content lookup) in.
 */
export const CRITICAL_FLAGS: ReadonlySet<string> = new Set(["critical_low", "critical_high"]);
export const ATTENTION_FLAGS: ReadonlySet<string> = new Set([
  "low",
  "high",
  "borderline_low",
  "borderline_high",
]);

export function isCriticalFlag(flag: string): boolean {
  return CRITICAL_FLAGS.has(flag);
}
export function isAttentionFlag(flag: string): boolean {
  return ATTENTION_FLAGS.has(flag);
}
export function isWithinRangeFlag(flag: string): boolean {
  return flag === "normal";
}

export interface TriageGroup<T> {
  key: string;
  label: string;
  params: T[];
}

export interface Triage<T> {
  /** critical_low / critical_high — rendered first, above everything, ungated (S1). */
  critical: T[];
  /** out-of-range, non-critical — the "needs attention" section, expanded. */
  attention: T[];
  /**
   * Tumour markers that are NOT critical — rendered as full, EXPANDED cards in
   * their own always-visible section, NEVER collapsed (Part B, 11.1 option 1). A
   * tumour marker that comes back in range is exactly the result a reader most
   * wants context on ("my PSA is normal — what does that mean?"); collapsing would
   * remove the C1 framing when it is most reassuring. A no-band marker (unparsed)
   * belongs here too, so its honest no-range state + C1 framing stay visible.
   */
  markers: T[];
  /** within-range (normal), grouped by panel — collapsed by default. */
  withinGroups: TriageGroup<T>[];
  /** could not be compared to a range (unparsed) — its own honest group. */
  uncomparable: T[];
  /** total within-range count (for the summary / headers). */
  withinCount: number;
}

/**
 * Split parameters into the triage buckets. `panelOf` maps a canonical name to
 * its panel `{key,label}` for the within-range grouping; unknown → "other".
 * `isTumourMarker` (optional) marks a parameter as a tumour marker so it is never
 * collapsed. Panel groups and the params within them preserve first-appearance
 * order.
 */
export function triageParams<T extends { canonical: string; flag: string }>(
  params: readonly T[],
  panelOf: (canonical: string) => { key: string; label: string },
  isTumourMarker: (canonical: string) => boolean = () => false,
): Triage<T> {
  const critical: T[] = [];
  const attention: T[] = [];
  const markers: T[] = [];
  const uncomparable: T[] = [];

  const groupOrder: string[] = [];
  const groups = new Map<string, TriageGroup<T>>();

  for (const p of params) {
    if (isCriticalFlag(p.flag)) {
      // C5 — a critical tumour marker still renders its urgent message first,
      // ungated, exactly like any other critical value. The calmer category
      // framing sits alongside it, never instead of it.
      critical.push(p);
    } else if (isTumourMarker(p.canonical)) {
      // Every non-critical tumour marker — in range, out of range or no-band —
      // renders expanded in its own section, never collapsed (11.1).
      markers.push(p);
    } else if (isAttentionFlag(p.flag)) {
      attention.push(p);
    } else if (isWithinRangeFlag(p.flag)) {
      const { key, label } = panelOf(p.canonical);
      let g = groups.get(key);
      if (!g) {
        g = { key, label, params: [] };
        groups.set(key, g);
        groupOrder.push(key);
      }
      g.params.push(p);
    } else {
      // unparsed / unknown flag — could not be compared to a range.
      uncomparable.push(p);
    }
  }

  return {
    critical,
    attention,
    markers,
    withinGroups: groupOrder.map((k) => groups.get(k)!),
    uncomparable,
    withinCount: [...groups.values()].reduce((n, g) => n + g.params.length, 0),
  };
}
