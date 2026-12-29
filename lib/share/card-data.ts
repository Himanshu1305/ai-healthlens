/**
 * lib/share/card-data.ts — Dec 2026. What goes on the shareable summary card.
 *
 * Privacy by construction: CardData has no field that could hold a patient name,
 * a test name, a value, a unit, a range or a date. Only the in-range score, one
 * good/attention status per body system and the next-step urgency.
 */
import type { Glance, GlanceSystem } from "@/lib/results/glance";

export type CardUrgency = "week" | "nextVisit" | "routine";

export interface CardData {
  score: number | null;
  systems: { slug: GlanceSystem["slug"]; attention: boolean }[];
  urgency: CardUrgency;
}

export function cardDataFromGlance(glance: Glance): CardData {
  return {
    score: glance.score,
    systems: glance.systems.map((s) => ({ slug: s.slug, attention: s.status !== "good" })),
    urgency: glance.critical > 0 ? "week" : glance.flagged > 0 ? "nextVisit" : "routine",
  };
}

/** The translated strings the card draws (from the shareCard + glance namespaces). */
export interface CardLabels {
  title: string;
  scoreLabel: string;
  noScore: string;
  systemsHeading: string;
  good: string;
  attention: string;
  more: (count: number) => string;
  systemName: (slug: GlanceSystem["slug"]) => string;
  nextStep: string;
  urgency: string;
  footer: string;
}
