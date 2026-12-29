/**
 * lib/results/glance.ts — Dec 2026. The "At a glance" box at the top of the
 * results page: one score, a body-system strip, food tips for low results and a
 * typical retest time. PURE + deterministic — built from the lab's own flags,
 * never from a model, and it never diagnoses.
 *
 *  - score = share of COMPARABLE results (a printed range, a number) that sit
 *    inside the lab's range. Honest by construction: no hidden weighting.
 *  - systems come from the guide page's primary system, else from the dictionary
 *    category (so the ~300 tests without a guide page still land somewhere).
 *  - retest weeks are typical recheck intervals per system, shown as "typical —
 *    your doctor may advise differently", never as an instruction.
 */
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { BODY_SYSTEMS, type SystemSlug } from "@/content/systems/taxonomy";
import { foodLinkForResult, type ResultFoodLink } from "@/lib/results/food-link";

export interface GlanceParam {
  canonical: string;
  flag: string;
  hasRange: boolean;
  isQualitative?: boolean;
}

export type SystemStatus = "good" | "attention" | "urgent";

export interface GlanceSystem {
  slug: SystemSlug | "other";
  name: string;
  status: SystemStatus;
  tested: number;
  outOfRange: number;
  /** Names of the out-of-range tests in this system (for the chip tooltip/list). */
  flaggedNames: string[];
}

export interface Glance {
  /** 0–100, or null when nothing on the report has a usable range. */
  score: number | null;
  comparable: number;
  within: number;
  flagged: number;
  critical: number;
  systems: GlanceSystem[];
  foodTips: ResultFoodLink[];
  retest: { weeks: number; systemName: string | null; tests: string[] };
}

/** Dictionary category → body system, for tests without a guide page. */
const CATEGORY_TO_SYSTEM: Record<string, SystemSlug> = {
  cbc: "blood-haemoglobin",
  coagulation: "blood-haemoglobin",
  iron: "blood-haemoglobin",
  lipid: "heart-cholesterol",
  cardiac: "heart-cholesterol",
  diabetes: "blood-sugar",
  liver: "liver",
  kidney: "kidney",
  urine: "kidney",
  electrolytes: "kidney",
  thyroid: "thyroid",
  vitamins: "vitamins-minerals",
  minerals: "vitamins-minerals",
  hormones: "hormones",
  inflammation: "inflammation-immunity",
  infection: "infection",
  tumour: "cancer-markers",
  pancreas: "pancreas",
};

/**
 * Typical recheck interval (weeks) after an out-of-range result, by system.
 * Conservative, commonly used intervals (e.g. HbA1c reflects ~3 months; thyroid
 * hormones settle over ~6–8 weeks). Tumour markers and infection are left to the
 * doctor (null) — we never suggest a schedule there.
 */
export const RETEST_WEEKS: Record<SystemSlug, number | null> = {
  "heart-cholesterol": 12,
  "blood-sugar": 12,
  liver: 6,
  kidney: 6,
  thyroid: 8,
  "blood-haemoglobin": 6,
  "vitamins-minerals": 12,
  "bone-calcium": 12,
  pancreas: 12,
  "inflammation-immunity": 4,
  hormones: 8,
  "cancer-markers": null,
  infection: null,
};
/** Everything within range → a yearly check-up is the usual rhythm. */
export const ROUTINE_RETEST_WEEKS = 52;

const CRITICAL = new Set(["critical_low", "critical_high"]);
const OUT = new Set(["low", "high", "borderline_low", "borderline_high", "critical_low", "critical_high"]);

function isComparable(p: GlanceParam): boolean {
  return p.hasRange && !p.isQualitative && (OUT.has(p.flag) || p.flag === "normal");
}

/** Medicine levels say how much of a drug is in the blood, not how an organ is
 *  doing, so they never colour a body-system chip (29 Dec review). */
const MEDICINE_LEVELS = new Set(["Lithium", "Valproic Acid", "lithium", "valproate", "Digoxin", "Phenytoin", "Carbamazepine", "Tacrolimus", "Cyclosporine"]);

export function systemFor(canonical: string, category: string | null | undefined): SystemSlug | "other" {
  if (MEDICINE_LEVELS.has(canonical) || category === "drug_levels") return "other";
  const page = getParameterPageByCanonical(canonical);
  if (page?.primarySystem) return page.primarySystem as SystemSlug;
  const mapped = category ? CATEGORY_TO_SYSTEM[category] : undefined;
  return mapped ?? "other";
}

export function buildGlance(
  params: readonly GlanceParam[],
  categoryOf: (canonical: string) => string | null | undefined = () => null,
): Glance {
  const comparable = params.filter(isComparable);
  const within = comparable.filter((p) => p.flag === "normal").length;
  const flaggedParams = comparable.filter((p) => OUT.has(p.flag));
  const critical = flaggedParams.filter((p) => CRITICAL.has(p.flag)).length;
  const score = comparable.length > 0 ? Math.round((within / comparable.length) * 100) : null;

  const bySystem = new Map<string, GlanceSystem>();
  for (const p of comparable) {
    const slug = systemFor(p.canonical, categoryOf(p.canonical));
    const name = slug === "other" ? "Other tests" : BODY_SYSTEMS[slug].name;
    const g = bySystem.get(slug) ?? { slug, name, status: "good" as SystemStatus, tested: 0, outOfRange: 0, flaggedNames: [] };
    g.tested += 1;
    if (OUT.has(p.flag)) {
      g.outOfRange += 1;
      g.flaggedNames.push(p.canonical);
      g.status = CRITICAL.has(p.flag) ? "urgent" : g.status === "urgent" ? "urgent" : "attention";
    }
    bySystem.set(slug, g);
  }
  const rank: Record<SystemStatus, number> = { urgent: 0, attention: 1, good: 2 };
  const systems = [...bySystem.values()].sort(
    (a, b) => rank[a.status] - rank[b.status] || b.outOfRange - a.outOfRange || b.tested - a.tested,
  );

  const seen = new Set<string>();
  const foodTips: ResultFoodLink[] = [];
  for (const p of flaggedParams) {
    const link = foodLinkForResult(p.canonical, p.flag);
    if (link && !seen.has(link.href)) {
      seen.add(link.href);
      foodTips.push(link);
    }
  }

  // Retest: the SHORTEST typical interval among systems with an out-of-range
  // result that has a suggested interval. Routine yearly ONLY when every result
  // was compared and none is out of range: a result we could not compare (no
  // printed range, or a text result such as "Reactive") leaves it to the doctor.
  const allCompared = comparable.length > 0 && comparable.length === params.length;
  let retest: Glance["retest"] = { weeks: allCompared ? ROUTINE_RETEST_WEEKS : 0, systemName: null, tests: [] };
  if (flaggedParams.length > 0) {
    let best: { weeks: number; slug: SystemSlug } | null = null;
    for (const s of systems) {
      if (s.slug === "other" || s.outOfRange === 0) continue;
      const w = RETEST_WEEKS[s.slug];
      if (w !== null && (!best || w < best.weeks)) best = { weeks: w, slug: s.slug };
    }
    retest = best
      ? { weeks: best.weeks, systemName: BODY_SYSTEMS[best.slug].name, tests: flaggedParams.map((p) => p.canonical) }
      : { weeks: 0, systemName: null, tests: flaggedParams.map((p) => p.canonical) };
  }

  return { score, comparable: comparable.length, within, flagged: flaggedParams.length, critical, systems, foodTips, retest };
}

/** Plain-word label for a test name, only when it adds meaning beyond the name. */
export function plainLabel(canonical: string): string | null {
  const lay = getParameterPageByCanonical(canonical)?.layTerm?.trim();
  if (!lay) return null;
  const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const n = norm(canonical);
  const l = norm(lay).replace(/\b(test|level|count)\b/g, "").replace(/\s+/g, " ").trim();
  if (!l || l === n || l.includes(n) || n.includes(l)) return null;
  return lay.charAt(0).toLowerCase() + lay.slice(1);
}

/** All-day calendar event for a retest date (RFC 5545), no personal data. */
export function retestIcs(date: Date, tests: string[], now: Date = new Date()): string {
  const d = (x: Date) => x.toISOString().slice(0, 10).replace(/-/g, "");
  const next = new Date(date.getTime() + 24 * 3600 * 1000);
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const desc = (tests.length ? `Recheck: ${tests.join(", ")}. ` : "") + "Typical interval only — follow your doctor's advice. readmyreport.com";
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ReadMyReport//Retest reminder//EN",
    "BEGIN:VEVENT",
    `UID:retest-${d(date)}-${Math.abs(hash(tests.join("|")))}@readmyreport.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d(date)}`,
    `DTEND;VALUE=DATE:${d(next)}`,
    "SUMMARY:Blood test recheck",
    `DESCRIPTION:${esc(desc)}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Blood test recheck tomorrow",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function googleCalendarUrl(date: Date, tests: string[]): string {
  const d = (x: Date) => x.toISOString().slice(0, 10).replace(/-/g, "");
  const next = new Date(date.getTime() + 24 * 3600 * 1000);
  const details = (tests.length ? `Recheck: ${tests.join(", ")}. ` : "") + "Typical interval only — follow your doctor's advice.";
  const q = new URLSearchParams({ action: "TEMPLATE", text: "Blood test recheck", dates: `${d(date)}/${d(next)}`, details });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
