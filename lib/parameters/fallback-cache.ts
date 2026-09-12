/**
 * lib/parameters/fallback-cache.ts — NIGHT23 Task 5. Read/write the Tier-2
 * fallback cache. Dormant-safe: if the table does not exist yet (DDL in
 * NOTES_FALLBACK_CACHE.sql not applied), every call catches and returns null /
 * no-ops so extraction is never affected.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getCachedFallback(
  supabase: SupabaseClient,
  name: string,
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from("parameter_fallbacks")
      .select("description, t2_passed")
      .eq("name", name)
      .maybeSingle();
    if (error || !data || data.t2_passed === false) return null;
    return (data.description as string) ?? null;
  } catch {
    return null; // table not yet created
  }
}

export async function setCachedFallback(
  supabase: SupabaseClient,
  name: string,
  description: string,
): Promise<void> {
  try {
    await supabase
      .from("parameter_fallbacks")
      .upsert({ name, description, t2_passed: true }, { onConflict: "name" });
  } catch {
    /* table not yet created — dormant-safe no-op */
  }
}
