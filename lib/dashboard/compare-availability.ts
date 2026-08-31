/**
 * lib/dashboard/compare-availability.ts — when can two reports be compared, and
 * for WHOM (Phase 5, finding E).
 *
 * Comparison is per-person: it must only ever line up ONE person's reports.
 * Comparing a parent's result against your own would be actively misleading
 * (Phase 5.2), so the dashboard link and the compare page both scope to the
 * selected person's reports (matched by member_id). With fewer than two the link
 * would simply vanish — instead we EXPLAIN why (Phase 5.1).
 */

export interface CompareAvailability {
  /** Two or more reports for this person → comparison is available. */
  available: boolean;
  /** Exactly one report → show the calm "needs a second report" explanation. */
  explainSingle: boolean;
}

export function compareAvailability(personReportCount: number): CompareAvailability {
  return {
    available: personReportCount >= 2,
    explainSingle: personReportCount === 1,
  };
}
