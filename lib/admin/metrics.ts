/**
 * lib/admin/metrics.ts — PURE shaping of the admin business metrics.
 *
 * Everything here takes ALREADY-AGGREGATED inputs (counts + group-by rows from
 * the DB) and shapes them for display: ordering, plain-language labels, the
 * conversion-rate arithmetic, zero-states, and the country→total invariant. It
 * NEVER touches a raw user row and holds NO PII — only counts and labels. The
 * aggregation itself (count / group by) is done in the DB (lib/admin/queries.ts);
 * this module never fetches or loops over raw rows.
 *
 * Plain-language labels (S1–S8) apply even to this internal tool.
 */
import { formatMinor, type Currency } from "@/lib/pricing";

export interface AdminMetricsInput {
  users: {
    total: number;
    last7: number;
    last30: number;
    byPlan: { free: number; pro: number; unlimited: number; admin: number };
    /** One row per country PRESENT in the data (incl. a null bucket) — a country
     *  with zero users is simply absent (group by never emits it). */
    byCountry: { code: string | null; count: number }[];
  };
  reports: {
    total: number;
    complete: number;
    failed: number;
    /** queued + ocr + extracting + analyzing — anything not yet terminal. */
    processing: number;
    last7: number;
    last30: number;
    pdf: number;
    image: number;
    /** input_kind null/other (older rows predate the column). */
    unknownKind: number;
  };
  conversion: {
    freeUsersAtLimit: number;
    activeSubscriptions: number;
    revenueByCurrency: { currency: string; totalMinor: number }[];
    lifetimeSeats: { claimed: number; cap: number };
  };
  content: {
    /** Aggregated (name, count) rows, already limited server-side. */
    topParameters: { name: string; count: number }[];
  };
}

export interface LabelledCount {
  label: string;
  count: number;
}

export interface AdminMetricsVM {
  users: {
    total: number;
    last7: number;
    last30: number;
    plans: LabelledCount[];
    countries: LabelledCount[];
    /** Sum across the country breakdown — equals `total` (every user counted). */
    countrySum: number;
  };
  reports: {
    total: number;
    statuses: LabelledCount[];
    last7: number;
    last30: number;
    kinds: LabelledCount[];
  };
  conversion: {
    freeUsersAtLimit: number;
    paidUsers: number;
    conversionRatePct: number;
    activeSubscriptions: number;
    revenue: { label: string; amount: string }[];
    lifetime: { claimed: number; cap: number; label: string };
  };
  content: {
    topParameters: LabelledCount[];
  };
}

/** Paid users = pro + unlimited + admin (every non-free plan). */
export function paidUserCount(byPlan: AdminMetricsInput["users"]["byPlan"]): number {
  return byPlan.pro + byPlan.unlimited + byPlan.admin;
}

/** Conversion = paid ÷ total, as a rounded percentage. Zero users → 0 (no divide-by-zero). */
export function conversionRatePct(total: number, paid: number): number {
  if (total <= 0) return 0;
  return Math.round((paid / total) * 100);
}

/** A country code → a display label; a null/empty code becomes "Unknown". */
function countryLabel(code: string | null): string {
  const c = (code ?? "").trim();
  return c.length ? c : "Unknown";
}

const CURRENCIES: ReadonlySet<string> = new Set(["INR", "USD"]);

function formatRevenue(currency: string, totalMinor: number): string {
  return CURRENCIES.has(currency)
    ? formatMinor(currency as Currency, totalMinor)
    : `${totalMinor} ${currency}`;
}

/**
 * Shape the raw aggregates into the dashboard view model. Deterministic and pure;
 * safe on all-zero input (renders zero-states, never throws).
 */
export function buildAdminMetrics(input: AdminMetricsInput): AdminMetricsVM {
  const { users, reports, conversion, content } = input;

  const plans: LabelledCount[] = [
    { label: "Free", count: users.byPlan.free },
    { label: "Pro", count: users.byPlan.pro },
    { label: "Unlimited", count: users.byPlan.unlimited },
    { label: "Admin", count: users.byPlan.admin },
  ];

  // Country breakdown: null→Unknown, sorted by count desc then label. A country
  // with zero users is never present (group by does not emit it). The sum equals
  // the total user count — every user is in exactly one bucket.
  const countries: LabelledCount[] = users.byCountry
    .map((r) => ({ label: countryLabel(r.code), count: r.count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const countrySum = countries.reduce((s, c) => s + c.count, 0);

  const statuses: LabelledCount[] = [
    { label: "Complete", count: reports.complete },
    { label: "Failed", count: reports.failed },
    { label: "Still processing", count: reports.processing },
  ];

  const kinds: LabelledCount[] = [
    { label: "PDF", count: reports.pdf },
    { label: "Photo", count: reports.image },
    { label: "Unknown", count: reports.unknownKind },
  ];

  const paid = paidUserCount(users.byPlan);

  const revenue = conversion.revenueByCurrency.map((r) => ({
    label: r.currency,
    amount: formatRevenue(r.currency, r.totalMinor),
  }));

  const { claimed, cap } = conversion.lifetimeSeats;

  // Top parameters: keep the server order (count desc) but re-sort defensively so
  // the display is always correct; an unmatched raw name is kept verbatim.
  const topParameters: LabelledCount[] = content.topParameters
    .map((p) => ({ label: p.name || "(unnamed)", count: p.count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    users: {
      total: users.total,
      last7: users.last7,
      last30: users.last30,
      plans,
      countries,
      countrySum,
    },
    reports: {
      total: reports.total,
      statuses,
      last7: reports.last7,
      last30: reports.last30,
      kinds,
    },
    conversion: {
      freeUsersAtLimit: conversion.freeUsersAtLimit,
      paidUsers: paid,
      conversionRatePct: conversionRatePct(users.total, paid),
      activeSubscriptions: conversion.activeSubscriptions,
      revenue,
      lifetime: {
        claimed,
        cap,
        label: `${claimed} of ${cap} claimed`,
      },
    },
    content: { topParameters },
  };
}
