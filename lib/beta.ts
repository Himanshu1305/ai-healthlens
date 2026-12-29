/**
 * Friends & Family beta — every signed-in account gets the Pro features free
 * until BETA_ENDS_AT (end of 31 Jan 2027, India time). After that date the
 * real plan (profiles.plan) applies again with no code change.
 *
 * Guests (signed out) are NOT lifted: they keep the free try-it limit, and
 * signing up free unlocks the beta. That keeps the anonymous path cheap and
 * gives every beta user an account we can ask for feedback.
 *
 * Kill switch: set RMR_BETA=off to end the beta early.
 */
export const BETA_ENDS_AT = "2027-01-31T23:59:59+05:30";

export function isBetaActive(now: Date = new Date()): boolean {
  if (process.env.RMR_BETA === "off") return false;
  return now.getTime() <= Date.parse(BETA_ENDS_AT);
}
