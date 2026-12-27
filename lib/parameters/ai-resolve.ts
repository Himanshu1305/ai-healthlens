/**
 * lib/parameters/ai-resolve.ts — the LAST matching step, for printed names the
 * deterministic ladder could not place (other languages such as "(S) Holesterol",
 * "Hormone anti-Mullérienne", OCR-split words like "Co les te rol HDL", odd lab
 * wording).
 *
 * One batched Gemini call per report, CONSTRAINED to our own dictionary: the model
 * may only answer with one of our canonical_name keys or null. Anything else is
 * dropped. Every answer (including "no match") is cached in
 * parameter_name_resolutions, so each distinct printed name costs one call, ever.
 *
 * Safety: an AI match only enriches the card (guide page, explanation). The flag
 * still comes from the lab's printed range (see canonicalize.ts, matchMethod "ai").
 * Still-unknown names are logged to missing_parameters for the content backlog.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type DictEntry = { canonical_name: string; display_name: string };
/** names → canonical_name (or null). Never throws to the caller's detriment. */
export type NameResolver = (names: string[], dict: DictEntry[]) => Promise<Map<string, string | null>>;
export type ModelCall = (system: string, user: string) => Promise<string>;

const SYSTEM = `You map lab-report test names (any language, any lab wording, possibly OCR-damaged) to a fixed dictionary of analytes.

For each input name, answer with EXACTLY one canonical_name from the dictionary that is the SAME analyte, or null.

Hard rules:
- Same analyte only. Never map to a related but different test.
- BUN (blood urea nitrogen) is NOT urea. Total, direct and indirect bilirubin are different. Free and total hormones are different (free T4 ≠ total T4, free testosterone ≠ total testosterone). hs-CRP ≠ CRP. A percentage differential (e.g. "Neutrophils %") ≠ an absolute count.
- Ratios, indexes and calculated risk factors map only to a dictionary entry that is that exact ratio; otherwise null.
- Plain "Glucose" with no fasting/random/post-meal qualifier → null.
- Urine tests map only to urine_* entries; blood tests never map to urine_* entries.
- If unsure, null.

Reply with JSON only: {"<input name>": "<canonical_name or null>", ...}`;

export function normKey(name: string): string {
  return (name ?? "").toLowerCase().normalize("NFKC").replace(/\s+/g, " ").trim();
}

/** Parse and validate the model's JSON: only known canonical names survive. */
export function parseResolution(raw: string, names: string[], dict: DictEntry[]): Map<string, string | null> {
  const allowed = new Set(dict.map((d) => d.canonical_name));
  const out = new Map<string, string | null>();
  let obj: Record<string, unknown> = {};
  try {
    const m = raw.match(/\{[\s\S]*\}/);
    obj = m ? (JSON.parse(m[0]) as Record<string, unknown>) : {};
  } catch {
    obj = {};
  }
  for (const n of names) {
    const v = obj[n];
    out.set(n, typeof v === "string" && allowed.has(v) ? v : null);
  }
  return out;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), ms);
    p.then((v) => {
      clearTimeout(t);
      resolve(v);
    }).catch(() => {
      clearTimeout(t);
      resolve(null);
    });
  });
}

const TIMEOUT_MS = 15000;
const MAX_NAMES = 60;

/**
 * Build the production resolver: cache → one model call for the rest → cache the
 * answers → log still-unknown names to missing_parameters. Every DB step is
 * best-effort (a missing table never breaks a report).
 */
export function makeNameResolver(supabase: SupabaseClient, call?: ModelCall): NameResolver {
  const caller: ModelCall =
    call ??
    (async (system, user) => {
      const { callGeminiWithSystem } = await import("@/lib/ai/providers/gemini");
      const r = await callGeminiWithSystem(system, user, "flash");
      return r.text;
    });

  return async (names, dict) => {
    const result = new Map<string, string | null>();
    const list = [...new Set(names.map((n) => n.trim()).filter((n) => n && n.length <= 160))].slice(0, MAX_NAMES);
    if (list.length === 0) return result;

    // 1) cache
    const keyOf = new Map(list.map((n) => [n, normKey(n)]));
    const cached = new Map<string, string | null>();
    try {
      const { data } = await supabase
        .from("parameter_name_resolutions")
        .select("name_key, canonical_name")
        .in("name_key", [...new Set(keyOf.values())]);
      for (const r of (data ?? []) as Array<{ name_key: string; canonical_name: string | null }>) {
        cached.set(r.name_key, r.canonical_name);
      }
    } catch {
      /* table missing → no cache */
    }
    const todo: string[] = [];
    for (const n of list) {
      const k = keyOf.get(n)!;
      if (cached.has(k)) result.set(n, cached.get(k) ?? null);
      else todo.push(n);
    }

    // 2) one constrained model call for the rest
    if (todo.length > 0) {
      const dictText = dict.map((d) => `${d.canonical_name} — ${d.display_name}`).join("\n");
      const user = `Dictionary (canonical_name — display name):\n${dictText}\n\nInput names (JSON array):\n${JSON.stringify(todo)}`;
      const raw = await withTimeout(caller(SYSTEM, user), TIMEOUT_MS);
      if (raw !== null) {
        const parsed = parseResolution(raw, todo, dict);
        const rows: Array<{ name_key: string; raw_name: string; canonical_name: string | null }> = [];
        for (const n of todo) {
          const v = parsed.get(n) ?? null;
          result.set(n, v);
          rows.push({ name_key: keyOf.get(n)!, raw_name: n, canonical_name: v });
        }
        try {
          await supabase.from("parameter_name_resolutions").upsert(rows, { onConflict: "name_key" });
        } catch {
          /* best effort */
        }
      }
    }

    // 3) still unknown → content backlog
    const missing = list.filter((n) => !result.get(n));
    if (missing.length > 0) await logMissingParameters(supabase, missing);
    return result;
  };
}

/** Upsert-and-count unknown names into missing_parameters (best effort). */
export async function logMissingParameters(supabase: SupabaseClient, names: string[]): Promise<void> {
  try {
    await supabase.rpc("log_missing_parameters", { p_names: names });
  } catch {
    /* best effort */
  }
}
