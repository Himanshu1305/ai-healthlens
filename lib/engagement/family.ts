/**
 * lib/engagement/family.ts — family completeness as a FACT, not a score.
 *
 * "3 of 4 family members have a report from the last year." No gamified scoring,
 * no pressure, no nudges — just a truthful count the user can act on or ignore.
 *
 * Pure: `now` is injected.
 */
import { monthsBetween } from "@/lib/engagement/retest";

export interface FamilyMemberReportState {
  /** ISO date of the member's most recent report, or undefined if none. */
  lastReportISO?: string;
}

export interface FamilyCompleteness {
  withRecentReport: number;
  total: number;
  label: string;
}

export function familyCompleteness(
  members: FamilyMemberReportState[],
  nowISO: string,
  windowMonths = 12,
): FamilyCompleteness {
  const total = members.length;
  const withRecentReport = members.filter(
    (m) =>
      m.lastReportISO !== undefined &&
      monthsBetween(m.lastReportISO, nowISO) < windowMonths,
  ).length;

  let label: string;
  if (total === 0) {
    label = "No family members added yet.";
  } else {
    label = `${withRecentReport} of ${total} family member${
      total === 1 ? "" : "s"
    } have a report from the last year.`;
  }

  return { withRecentReport, total, label };
}
