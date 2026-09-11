/**
 * lib/results/borderline.ts — Session 3 Task 5. The calm, medically-accurate
 * context note shown ONLY on a borderline flag. Reference intervals are defined
 * to cover 95% of a reference population (CLSI EP28-A3c), so 1 in 20 healthy
 * people sit just outside — deeply reassuring, and never a diagnosis or a
 * prediction about the reader. Shared by the card and the doctor PDF so the
 * wording can never drift.
 */
export const BORDERLINE_CONTEXT =
  "Reference ranges are set to include 95% of healthy people — 1 in 20 people in good health will have a result just outside the range. A borderline result is usually discussed at a routine appointment.";

/** The source behind the 95% reference-interval definition. */
export const BORDERLINE_SOURCE = "CLSI EP28-A3c";

/** True only for a borderline flag — never for high/low/critical/normal. */
export function isBorderline(flag: string): boolean {
  return flag === "borderline_low" || flag === "borderline_high";
}
