/**
 * lib/ai/translation-memory.ts — 31 Dec 2026 (flag lang_memory). Checked
 * translations of OUR OWN library text (test names, one-liners, range notes,
 * fixed guide lines) are stored once per language and reused by later reports,
 * so a report only waits for the text that is really its own. Report-specific
 * text (values, summaries, questions) is never stored here. The key is a hash of
 * the exact English text: any edit to the English is a new, untranslated key.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

const TABLE = "translation_memory";

export async function sourceHash(english: string): Promise<string> {
  const bytes = new TextEncoder().encode(english);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** English → native for every library string already in memory. */
export async function memoryLookup(
  service: SupabaseClient,
  lang: string,
  english: string[],
): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  if (english.length === 0) return found;
  try {
    const hashes = await Promise.all(english.map(sourceHash));
    const byHash = new Map(hashes.map((h, i) => [h, english[i]]));
    for (let i = 0; i < hashes.length; i += 200) {
      const { data, error } = await service
        .from(TABLE)
        .select("source_hash, source, target")
        .eq("language", lang)
        .in("source_hash", hashes.slice(i, i + 200));
      if (error || !Array.isArray(data)) return found;
      for (const r of data as Array<{ source_hash: string; source: string; target: string }>) {
        const en = byHash.get(r.source_hash);
        // Same hash AND same text — never trust a hash alone.
        if (en !== undefined && r.source === en && r.target) found.set(en, r.target);
      }
    }
  } catch {
    /* no memory: everything is written fresh */
  }
  return found;
}

/** Store newly checked library translations. Best effort; never throws. */
export async function memoryStore(
  service: SupabaseClient,
  lang: string,
  pairs: Array<[string, string]>,
  model: string,
): Promise<void> {
  if (pairs.length === 0) return;
  try {
    const rows = await Promise.all(
      pairs.map(async ([source, target]) => ({ language: lang, source_hash: await sourceHash(source), source, target, model })),
    );
    await service.from(TABLE).upsert(rows, { onConflict: "language,source_hash", ignoreDuplicates: true });
  } catch {
    /* best effort */
  }
}
