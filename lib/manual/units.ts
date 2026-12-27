/**
 * lib/manual/units.ts — "is this the same unit?" for hand-entered results.
 *
 * Deliberately strict: only different SPELLINGS of one unit are equal (µ/u,
 * mcg/ug, gm%/g/dL, /cumm//µL, mIU/L = µIU/mL). Anything unknown is different,
 * so a value in an unfamiliar unit is never compared with a range that was
 * published in another unit. No conversion happens here.
 */
export function unitKey(unit: string | null | undefined): string {
  let u = (unit ?? "")
    .normalize("NFKC") // µ (micro sign) → μ, ² → 2, ³ → 3
    .toLowerCase()
    .replace(/[μµ]/g, "u")
    .replace(/\s+/g, "")
    .replace(/cu\.?mm|cumm|mm\^?3/g, "ul")
    .replace(/mcg/g, "ug")
    .replace(/^gms?(?=%|\/)/, "g");
  if (u === "g%") u = "g/dl";
  if (u === "mg%") u = "mg/dl";
  if (u === "cells/ul" || u === "cell/ul") u = "/ul";
  if (u === "miu/l") u = "uiu/ml"; // numerically identical
  return u;
}

/** Two non-empty units that are spellings of the same unit. */
export function sameUnit(a: string | null | undefined, b: string | null | undefined): boolean {
  const ka = unitKey(a);
  return ka !== "" && ka === unitKey(b);
}
