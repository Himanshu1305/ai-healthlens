/**
 * lib/flags.ts — server-side on/off switches (public.feature_flags, migration
 * 0040). Read with the service client only. A missing table, row or error means
 * the given default, so a switch can never break a report.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type FlagKey =
  | "slim_analysis"
  | "lang_shown_only"
  | "lang_memory"
  | "lang_english_note"
  | "reading_low_thinking"
  | "reading_low_thinking_bench"
  | "early_values"
  | "explanation_low_thinking"
  | "explanation_low_thinking_bench"
  | "free_reader_shadow"
  | "critical_limits";

const TTL_MS = 30_000;
let cache: { at: number; values: Map<string, boolean> } | null = null;

export async function loadFlags(service: SupabaseClient): Promise<Map<string, boolean>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.values;
  const values = new Map<string, boolean>();
  try {
    const { data, error } = await service.from("feature_flags").select("key, enabled");
    if (!error && Array.isArray(data)) for (const r of data as Array<{ key: string; enabled: boolean }>) values.set(r.key, !!r.enabled);
  } catch {
    /* defaults */
  }
  cache = { at: Date.now(), values };
  return values;
}

export async function flagOn(service: SupabaseClient, key: FlagKey, fallback = false): Promise<boolean> {
  const v = (await loadFlags(service)).get(key);
  return v === undefined ? fallback : v;
}

/** Tests only. */
export function _resetFlagCache() {
  cache = null;
}
