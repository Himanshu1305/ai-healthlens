/**
 * lib/context/persona.ts — NIGHT23 Task 34.
 *
 * A session-only "who are you this visit" hint, used ONLY to frame the opening
 * line of a results explanation. It is deliberately NOT identity:
 *
 *   - the allowed values are a fixed, non-identifying enum (no free text, so no
 *     PII can ever be entered);
 *   - it is stored in sessionStorage, so it is cleared when the tab closes and
 *     never reaches the server or any persistent store;
 *   - it never gates access to anything — it only changes tone/ordering.
 *
 * verify:pii must stay green: this file contains no user data, only an enum.
 */

export const PERSONA_CONTEXTS = [
  "routine",
  "managing",
  "pregnancy",
  "caregiver",
  "firsttime",
] as const;

export type PersonaContext = (typeof PERSONA_CONTEXTS)[number];

/** The sessionStorage key. Session-scoped on purpose — cleared when the tab closes. */
export const PERSONA_STORAGE_KEY = "rmr_context";

export function isPersonaContext(v: unknown): v is PersonaContext {
  return typeof v === "string" && (PERSONA_CONTEXTS as readonly string[]).includes(v);
}

/**
 * framingForContext — maps a persona to a framing MODE + a short, T2-safe note.
 * Pure: no storage, no DOM, safe on the server. The note never names a
 * diagnosis and never predicts an outcome — it only sets expectations for how
 * the explanation is written.
 */
export interface Framing {
  /** reassurance-first | continuity-first | neutral */
  mode: "reassurance" | "continuity" | "neutral";
  note: string;
}

const FRAMINGS: Record<PersonaContext, Framing> = {
  routine: {
    mode: "reassurance",
    note: "We will walk through your results calmly, starting with the overall picture.",
  },
  managing: {
    mode: "continuity",
    note: "We will focus on the values you are likely already tracking, so you can see them in context.",
  },
  pregnancy: {
    mode: "continuity",
    note: "We will explain each value in plain words; your own care team's targets always come first.",
  },
  caregiver: {
    mode: "neutral",
    note: "We will keep the explanation clear and shareable, so it is easy to discuss together.",
  },
  firsttime: {
    mode: "reassurance",
    note: "We will explain the basics first, with no assumed knowledge and no jargon.",
  },
};

export function framingForContext(v: unknown): Framing {
  return isPersonaContext(v) ? FRAMINGS[v] : { mode: "neutral", note: "" };
}

/** SSR-safe reader. Returns null on the server or when nothing is set. */
export function readPersonaContext(): PersonaContext | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.sessionStorage.getItem(PERSONA_STORAGE_KEY);
    return isPersonaContext(v) ? v : null;
  } catch {
    return null;
  }
}

/** SSR-safe writer. Silently no-ops if storage is unavailable. */
export function writePersonaContext(v: PersonaContext): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PERSONA_STORAGE_KEY, v);
  } catch {
    /* storage blocked — framing simply stays neutral */
  }
}
