/**
 * lib/results/unit.ts — strip reference-band LABELS that leaked into a unit.
 *
 * RANGES Bug 2 (reproduced): when a lab prints a banded range, the desirable-band
 * keyword ("Low", "Normal", "High risk", "Desirable", "Deficiency", …) can leak
 * into the unit column during raw-text extraction, so a healthy value renders as
 * "164 mg/dL Low" — reading like a flag on an in-range value. The stored `flag` is
 * correctly "unparsed" (the frozen flagging path never flags a null range), so the
 * only harm is this display string.
 *
 * This is a SAFETY sanitiser applied at DISPLAY time (build.ts) so it protects
 * already-stored reports without re-analysis, and at EXTRACTION time so new
 * uploads store a clean unit. It removes only trailing tokens that are pure
 * band-status words — no real lab unit (mg/dL, g/dL, U/L, %, ng/mL, Lakhs/cumm, …)
 * is one of these, so a genuine unit is never altered.
 */
const BAND_WORDS = new Set([
  "low",
  "high",
  "normal",
  "desirable",
  "undesirable",
  "borderline",
  "optimal",
  "moderate",
  "target",
  "risk",
  "very",
  "above",
  "below",
  "reduced",
  "increased",
  "elevated",
  "deficiency",
  "deficient",
  "sufficiency",
  "sufficient",
  "insufficiency",
  "insufficient",
  "adequate",
  "inadequate",
  "severe",
  "mild",
]);

/**
 * Return the unit with any trailing band-status words removed. Strips from the
 * right, stopping at the first token that is a real unit. If the whole "unit" was
 * a band label (nothing real remains), returns "".
 */
export function sanitizeUnit(unit: string | null | undefined): string {
  const s = (unit ?? "").trim();
  if (!s) return "";
  const tokens = s.split(/\s+/);
  while (tokens.length > 0) {
    const bare = tokens[tokens.length - 1].toLowerCase().replace(/[^a-z]/g, "");
    if (bare && BAND_WORDS.has(bare)) {
      tokens.pop();
    } else {
      break;
    }
  }
  return tokens.join(" ").trim();
}
