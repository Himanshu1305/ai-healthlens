/**
 * content/compare/data.ts — the free-vs-paid comparison (Phase 5).
 *
 * The gated rows are DERIVED from lib/entitlements.ts — the single source of
 * truth for what each plan unlocks — so the table can never drift from the real
 * gating. The always-free rows are the data/safety guarantee: every value, unit,
 * range, flag and critical alert is free on every plan, never gated.
 */
import { entitlementsFor, type Entitlements } from "@/lib/entitlements";

export interface CompareRow {
  label: string;
  free: string;
  pro: string;
  /**
   * The entitlements field this row is derived from, or null for an always-free
   * data/safety row. The test cross-checks each derived row against
   * entitlementsFor('free'|'pro')[field] so the table matches the source of truth.
   */
  field: keyof Entitlements | null;
}

const YES = "Yes";
const NO = "—";

function boolCell(v: boolean): string {
  return v ? YES : NO;
}

/** Build the comparison rows from the entitlements source of truth. */
export function buildCompareRows(): CompareRow[] {
  const free = entitlementsFor("free");
  const pro = entitlementsFor("pro");

  const reportsCell = (e: Entitlements): string =>
    e.maxReports === null ? "Unlimited" : e.reportsPeriod === "month" ? `${e.maxReports} a month` : `${e.maxReports} ever`;
  const familyCell = (e: Entitlements): string =>
    e.familyMembers > 0 ? `Up to ${e.familyMembers}` : NO;

  return [
    // Reports allowance (derived: maxReports).
    { label: "Reports", free: reportsCell(free), pro: reportsCell(pro), field: "maxReports" },
    // Always-free data + safety (never gated).
    { label: "Every value, unit, range and flag", free: YES, pro: YES, field: null },
    { label: "Comparison table with real numbers", free: YES, pro: YES, field: null },
    { label: "Critical value alerts", free: "Always", pro: "Always", field: null },
    { label: "All content pages", free: YES, pro: YES, field: null },
    // Gated interpretation + tools (derived from entitlements).
    { label: "Report summary and what it means", free: boolCell(free.trendInsights), pro: boolCell(pro.trendInsights), field: "trendInsights" },
    { label: "Cross-report doctor questions", free: boolCell(free.comparisonQuestions), pro: boolCell(pro.comparisonQuestions), field: "comparisonQuestions" },
    { label: "Doctor-visit PDF", free: boolCell(free.doctorVisitPdf), pro: boolCell(pro.doctorVisitPdf), field: "doctorVisitPdf" },
    { label: "Ask Meera — an AI health guide who knows your results", free: boolCell(free.assistant), pro: boolCell(pro.assistant), field: "assistant" },
    { label: "Family profiles", free: familyCell(free), pro: familyCell(pro), field: "familyMembers" },
    { label: "Retest reminders", free: boolCell(free.retestReminders), pro: boolCell(pro.retestReminders), field: "retestReminders" },
  ];
}

export const COMPARE_FAQS = [
  {
    q: "Is my data free to see on the free plan?",
    a: "Yes. Every value, unit, range and flag from your report is always free to see, on every plan. We never hide your own numbers behind a paywall.",
  },
  {
    q: "What do you get with Pro?",
    a: "Pro adds the interpretation and the tools: the plain-language report summary, cross-report doctor questions, the doctor-visit PDF, Ask Meera (an AI health guide who knows your results), family profiles and retest reminders. We keep adding to both plans.",
  },
  {
    q: "Can I upgrade or stay on the free plan?",
    a: "You can read two reports in full on the free plan and upgrade whenever you want. Your data is always yours and always visible, on either plan.",
  },
  {
    q: "Do you keep adding features?",
    a: "Yes. We keep adding to both the free and Pro plans, so this page is the always-current source of truth for what each tier includes today. Whatever changes, your own values, ranges, flags and critical safety messages stay free on every plan.",
  },
];

export const COMPARE_PAGE = {
  primaryKeyword: "free vs paid",
  h1: "Free vs Paid: What You Get With ReadMyReport",
  title: "Free vs Paid — What You Get | ReadMyReport",
  metaDescription:
    "Free vs paid on ReadMyReport: your data, ranges, flags and critical alerts are always free. Paid adds the report summary, doctor PDF and the tools.",
  lastReviewed: "2026-08-28",
  intro:
    "Here is exactly what you get on the free plan versus paid. The rule is simple: your data is always yours and always visible, and safety is never gated. Paid adds the interpretation and the tools.",
} as const;
