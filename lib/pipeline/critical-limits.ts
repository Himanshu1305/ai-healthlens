/**
 * lib/pipeline/critical-limits.ts — "get help now" danger limits (Jan 2027).
 *
 * Why this exists: the reference_ranges table (which also carries critical_low /
 * critical_high) is empty, so no value was ever flagged critical. Filling that
 * table is NOT the fix — a chosen dictionary range also replaces the lab's own
 * printed range for the normal/high/low decision, which breaks our rule that the
 * lab's printed range decides. These limits are applied ON TOP of whatever range
 * decides the flag: they only ever turn a value into critical_low/critical_high.
 *
 * Safety:
 *   - Adult limits, drafted from published hospital-lab critical-value lists
 *     (sources per row). They are OFF until a real, credentialed doctor reviews
 *     them and the `critical_limits` feature flag is switched on.
 *   - A limit applies only when the report's printed unit is one we recognise
 *     for that test (a value in an unknown unit is never compared).
 *   - Pure, no I/O — shared by the website and the edge pipeline.
 */

export type UnitGroup = "k_per_ul" | "per_ul" | "lakh_per_ul" | "mmol_l" | "mg_dl" | "g_dl" | "ratio";

export interface CriticalLimit {
  canonicalName: string;
  group: UnitGroup;
  low: number | null;
  high: number | null;
  source: string;
}

/** Normalise a printed unit into a comparable group, or null if unknown. */
export function unitGroup(raw: string | null | undefined): UnitGroup | null {
  const u = (raw ?? "")
    .toLowerCase()
    .replace(/[µμ]/g, "u")
    .replace(/³/g, "^3")
    .replace(/\s+/g, "")
    .replace(/^x/, "")
    .replace(/\*/g, "^")
    .replace(/(per|cells)/g, "")
    .replace(/\./g, "");
  if (u === "" || u === "ratio" || u === "inr") return "ratio";
  if (/^(10\^3|thou|k)\/(ul|cumm|cmm|mm3|mm\^3)$/.test(u) || /^10\^9\/l$/.test(u)) return "k_per_ul";
  if (/^\/?(ul|cumm|cmm|mm3|mm\^3)$/.test(u)) return "per_ul";
  if (/^lakhs?\/(cumm|ul|mm3)$/.test(u)) return "lakh_per_ul";
  if (u === "mmol/l" || u === "meq/l") return "mmol_l";
  if (u === "mg/dl") return "mg_dl";
  if (u === "g/dl" || u === "gm/dl" || u === "gms/dl") return "g_dl";
  return null;
}

const MAYO = "Mayo Clinic Laboratories, Critical Values / Critical Results List";
const IOWA = "University of Iowa Health Care, Critical Laboratory Tests and Values (adults)";
const MSSM = "Mount Sinai (Icahn) Pathology, Critical Value Notification List";

/**
 * DRAFT — pending doctor review. Adults only (the pipeline skips these for
 * anyone known to be under 18).
 */
export const CRITICAL_LIMITS: readonly CriticalLimit[] = [
  { canonicalName: "hemoglobin", group: "g_dl", low: 6.0, high: 20.0, source: MAYO },
  { canonicalName: "platelet_count", group: "k_per_ul", low: 40, high: 1000, source: MAYO },
  { canonicalName: "platelet_count", group: "per_ul", low: 40000, high: 1000000, source: MAYO },
  { canonicalName: "platelet_count", group: "lakh_per_ul", low: 0.4, high: 10, source: MAYO },
  { canonicalName: "wbc", group: "k_per_ul", low: null, high: 100, source: MAYO },
  { canonicalName: "wbc", group: "per_ul", low: null, high: 100000, source: MAYO },
  { canonicalName: "absolute_neutrophil_count", group: "k_per_ul", low: 0.5, high: null, source: MAYO },
  { canonicalName: "absolute_neutrophil_count", group: "per_ul", low: 500, high: null, source: MAYO },
  { canonicalName: "sodium", group: "mmol_l", low: 120, high: 160, source: MAYO },
  { canonicalName: "potassium", group: "mmol_l", low: 2.8, high: 6.2, source: IOWA },
  { canonicalName: "fasting_glucose", group: "mg_dl", low: 50, high: 450, source: IOWA },
  { canonicalName: "random_glucose", group: "mg_dl", low: 50, high: 450, source: IOWA },
  { canonicalName: "calcium", group: "mg_dl", low: 6.5, high: 13.0, source: MSSM },
  { canonicalName: "magnesium", group: "mg_dl", low: 1.0, high: 5.0, source: MSSM },
  { canonicalName: "bicarbonate", group: "mmol_l", low: 12, high: 40, source: MSSM },
  { canonicalName: "total_bilirubin", group: "mg_dl", low: null, high: 15.0, source: MSSM },
  { canonicalName: "inr", group: "ratio", low: null, high: 5.0, source: MAYO },
];

/** Danger limits for this test in this printed unit, or null. */
export function criticalLimitFor(
  canonicalName: string | null | undefined,
  printedUnit: string | null | undefined,
): { low: number | null; high: number | null } | null {
  if (!canonicalName) return null;
  const g = unitGroup(printedUnit);
  if (!g) return null;
  const hit = CRITICAL_LIMITS.find((l) => l.canonicalName === canonicalName && l.group === g);
  return hit ? { low: hit.low, high: hit.high } : null;
}
