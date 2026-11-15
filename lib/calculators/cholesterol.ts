/**
 * lib/calculators/cholesterol.ts — cholesterol ratios and non-HDL cholesterol.
 * Pure and dependency-free. Thresholds follow the NCEP ATP III convention for
 * the TC/HDL ratio; the LDL/HDL bands are the commonly used reference cut-offs.
 *
 *   TC/HDL  : optimal < 3.5, borderline 3.5–5.0, high > 5.0
 *   LDL/HDL : optimal < 2.0, borderline 2.0–3.0, high > 3.0
 *   non-HDL : total cholesterol − HDL (same units as the inputs)
 *
 * Both ratios are unit-free as long as the inputs share one unit (mg/dL or
 * mmol/L), so no unit conversion is needed here.
 */

export type LipidUnit = "mgdl" | "mmol";
export type RatioBand = "optimal" | "borderline" | "high";

export function tcHdlBand(ratio: number): RatioBand {
  if (ratio < 3.5) return "optimal";
  if (ratio <= 5.0) return "borderline";
  return "high";
}

export function ldlHdlBand(ratio: number): RatioBand {
  if (ratio < 2.0) return "optimal";
  if (ratio <= 3.0) return "borderline";
  return "high";
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export interface LipidInputs {
  total: number;
  hdl: number;
  ldl: number;
  /** Optional; when present the non-HDL figure is shown. */
  triglycerides?: number;
}

export interface LipidResult {
  tcHdl: number | null;
  tcHdlBand: RatioBand | null;
  ldlHdl: number | null;
  ldlHdlBand: RatioBand | null;
  nonHdl: number | null;
}

export function lipidRatios(i: LipidInputs): LipidResult {
  const ok = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;
  const tcHdl = ok(i.total) && ok(i.hdl) ? i.total / i.hdl : null;
  const ldlHdl = ok(i.ldl) && ok(i.hdl) ? i.ldl / i.hdl : null;
  const nonHdl = ok(i.triglycerides) && ok(i.total) && ok(i.hdl) ? i.total - i.hdl : null;
  return {
    tcHdl,
    tcHdlBand: tcHdl === null ? null : tcHdlBand(tcHdl),
    ldlHdl,
    ldlHdlBand: ldlHdl === null ? null : ldlHdlBand(ldlHdl),
    nonHdl,
  };
}
