/**
 * lib/results/voice-script.ts — Dec 2026. The words the "Listen" button speaks.
 * PURE + deterministic: built from the At a glance box, never from a model.
 *
 * It speaks body-system names and TEST NAMES only. It reads no value, unit,
 * range, date or patient name — Glance carries none of them. The only numbers
 * are counts (the in-range score, "x of y results", weeks to a recheck).
 */
import { BODY_SYSTEMS, type SystemSlug } from "@/content/systems/taxonomy";
import type { Glance, GlanceSystem } from "@/lib/results/glance";

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** One translator per message namespace, all for the same language. */
export interface VoiceTranslators {
  voice: Translate;
  glance: Translate;
  results: Translate;
  /** Body-system names live in the share card's namespace (system_<slug>). */
  shareCard: Translate;
}

export type TriageLevel = "all-clear" | "routine" | "timely";

const TRIAGE_KEY: Record<TriageLevel, string> = {
  "all-clear": "triageAllClear",
  routine: "triageRoutine",
  timely: "triageTimely",
};

/** Beyond this many names in one system, the rest are counted, not listed. */
export const MAX_SPOKEN_NAMES = 5;

/** The script as a list of sentences, in speaking order. */
export function buildVoiceScript(
  glance: Glance,
  triage: TriageLevel,
  locale: string,
  t: VoiceTranslators,
): string[] {
  const separator = locale === "ar" ? "، " : ", ";
  const out: string[] = [t.voice("greeting")];

  if (glance.score === null) {
    out.push(t.glance("noScore"));
  } else {
    out.push(t.voice("score", { score: glance.score }));
    out.push(t.glance("scoreExplain", { within: glance.within, total: glance.comparable }));
  }

  const systemLine = (s: GlanceSystem) => {
    const names = s.flaggedNames.slice(0, MAX_SPOKEN_NAMES);
    const rest = s.flaggedNames.length - names.length;
    if (rest > 0) names.push(t.voice("more", { count: rest }));
    return t.voice("systemLine", { system: t.shareCard(`system_${s.slug}`), names: names.join(separator) });
  };
  const urgent = glance.systems.filter((s) => s.status === "urgent");
  const attention = glance.systems.filter((s) => s.status === "attention");
  if (urgent.length > 0) out.push(t.voice("urgentIntro"), ...urgent.map(systemLine));
  if (attention.length > 0) out.push(t.voice("attentionIntro"), ...attention.map(systemLine));
  if (glance.score !== null && urgent.length === 0 && attention.length === 0) out.push(t.voice("noneNeedAttention"));

  out.push(t.results(TRIAGE_KEY[triage]));

  // Recheck line — the same wording as the box, with the system name translated.
  const { weeks, systemName } = glance.retest;
  const slug = (Object.keys(BODY_SYSTEMS) as SystemSlug[]).find((k) => BODY_SYSTEMS[k].name === systemName);
  if (glance.score === null || weeks === 0) {
    out.push(t.glance("retestNoInterval"));
  } else if (slug) {
    out.push(t.glance("retestTextSystem", { system: t.shareCard(`system_${slug}`), weeks }));
  } else {
    out.push(t.glance("retestTextRoutine"));
  }

  out.push(t.voice("discuss"));
  return out;
}
