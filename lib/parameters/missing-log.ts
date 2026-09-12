/**
 * lib/parameters/missing-log.ts — NIGHT1 Task 4. Log extracted parameters that
 * have NO matching content page, AFTER Task-1 alias canonicalization, to build a
 * ranked list of real-world content gaps.
 *
 * PRIVACY (non-negotiable): the payload carries ONLY the parameter name. NEVER a
 * patient value, report id, user id, lab name, or any PII. The DB adds a count and
 * a server timestamp. DDL lives in NOTES_MISSING_PARAMETERS.sql for manual
 * Supabase Studio execution — this module never creates the table.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { resolveAlias } from "@/lib/parameters/aliases";

/** The ENTIRE anonymized record. One field, by design — asserted in tests. */
export interface MissingParameterRecord {
  name: string;
}

/**
 * After alias resolution (Task 1), does this parameter still have no content page?
 * A matched parameter WITH a page is never a gap.
 */
export function isContentGap(rawName: string | null | undefined): boolean {
  const name = (rawName ?? "").trim();
  if (!name) return false;
  const canonical = resolveAlias(name) ?? name;
  return !getParameterPageByCanonical(canonical);
}

/**
 * Build the anonymized log payload for an extracted parameter, or null when it is
 * not a content gap (has a page) or the name is empty. The only field is the
 * canonical-or-raw NAME — no value, no identifier, no PII can be attached.
 */
export function missingParameterPayload(rawName: string | null | undefined): MissingParameterRecord | null {
  const name = (rawName ?? "").trim();
  if (!name) return null;
  const canonical = resolveAlias(name) ?? name;
  if (getParameterPageByCanonical(canonical)) return null; // has a content page → not a gap
  return { name: canonical };
}

/**
 * Fire-and-forget gap logging. Increments the count for an existing name or
 * inserts a new row (server-side, via the RPC in the NOTES file). Wrapped so a
 * missing table/RPC (DDL not yet applied) can NEVER break the extraction path.
 */
export async function logMissingParameter(
  supabase: SupabaseClient,
  rawName: string | null | undefined,
): Promise<void> {
  const payload = missingParameterPayload(rawName);
  if (!payload) return;
  try {
    await supabase.rpc("increment_missing_parameter", { p_name: payload.name });
  } catch {
    /* table / RPC may not exist yet (DDL in NOTES) — telemetry must never throw */
  }
}
