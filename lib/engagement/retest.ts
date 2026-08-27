/**
 * lib/engagement/retest.ts — gentle, opt-in retest reminders.
 *
 * Ethical-engagement rule: retention through usefulness only. A reminder is
 * queued ONLY when the user has consented to email, the last report for a
 * parameter is older than a sensible typical interval, and we have not already
 * reminded for that report. Copy is calm and defers to the doctor — never
 * fear-based, never "your health is at risk".
 *
 * Pure: `now` is injected. Intervals are typical guidance only — only a doctor
 * can decide what is right for an individual.
 */
import { entitlementsFor } from "@/lib/entitlements";

/** Sensible typical retest intervals in MONTHS, by canonical parameter. */
export const RETEST_INTERVAL_MONTHS: Record<string, number> = {
  HbA1c: 6,
  "Fasting Glucose": 12,
  "Postprandial Glucose": 12,
  "Total Cholesterol": 12,
  "LDL Cholesterol": 12,
  "HDL Cholesterol": 12,
  Triglycerides: 12,
  TSH: 12,
  "Vitamin D (25-OH)": 6,
  "Vitamin B12": 12,
  Ferritin: 6,
  "Serum Iron": 6,
  Creatinine: 12,
  eGFR: 12,
  Hemoglobin: 12,
};

const DEFAULT_INTERVAL_MONTHS = 12;

export function getRetestIntervalMonths(canonical: string): number {
  return RETEST_INTERVAL_MONTHS[canonical] ?? DEFAULT_INTERVAL_MONTHS;
}

/** Whole months elapsed between two ISO dates (from ≤ to). */
export function monthsBetween(fromISO: string, toISO: string): number {
  const from = new Date(fromISO);
  const to = new Date(toISO);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  let months =
    (to.getFullYear() - from.getFullYear()) * 12 +
    (to.getMonth() - from.getMonth());
  if (to.getDate() < from.getDate()) months -= 1;
  return Math.max(0, months);
}

export interface RetestReminderInput {
  parameterCanonical: string;
  lastReportISO: string;
  nowISO: string;
  hasEmailConsent: boolean;
  /** Report ids we have already sent a reminder for (idempotency). */
  remindedReportIds: string[];
  reportId: string;
}

/**
 * Whether a gentle retest reminder should be queued. False unless the user has
 * email consent, the report is past the typical interval, and we have not
 * already reminded for that report.
 */
export function shouldQueueRetestReminder(input: RetestReminderInput): boolean {
  if (!input.hasEmailConsent) return false;
  if (input.remindedReportIds.includes(input.reportId)) return false;
  const interval = getRetestIntervalMonths(input.parameterCanonical);
  return monthsBetween(input.lastReportISO, input.nowISO) >= interval;
}

/**
 * Retest reminders are a Pro feature (Session B, Phase 5.3). The reminder JOB
 * must SKIP free users entirely — never send a paid-feature email to a free
 * user. This is the plan gate the dispatcher applies before anything else.
 */
export function planAllowsRetestReminders(
  plan: string | null | undefined,
): boolean {
  return entitlementsFor(plan).retestReminders;
}

/**
 * The full job decision: the plan gate FIRST (free users are skipped), then the
 * existing consent/interval/idempotency conditions. Use this in the dispatcher
 * so a free user is never emailed.
 */
export function shouldSendRetestReminder(
  input: RetestReminderInput & { plan: string | null | undefined },
): boolean {
  if (!planAllowsRetestReminders(input.plan)) return false;
  return shouldQueueRetestReminder(input);
}

/** Calm reminder copy — invites, never alarms. */
export function buildRetestReminderCopy(
  canonical: string,
  months: number,
): string {
  return `It's been about ${months} months since your last ${canonical}. Many people retest around this time — worth asking your doctor if it's right for you.`;
}
