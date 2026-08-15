/**
 * lib/pipeline/notify.ts — post-completion emails (fire-and-forget).
 *
 * NEVER blocks the pipeline critical path and NEVER throws to the caller.
 * Emails carry only a counts-based summary and a link — NEVER individual
 * parameter names or values (those stay behind auth in the app).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ParameterMatch } from "@/lib/types";
import { hasLongitudinalConsent } from "@/lib/pipeline/store";

export interface CompletionReport {
  id: string;
  owner_id: string | null;
}

/** Counts-only summary line — safe for email (no parameter names/values). */
export function summaryLine(matches: ParameterMatch[]): string {
  const total = matches.length;
  const normal = matches.filter((m) => m.flag === "normal").length;
  return `${normal} of ${total} results within range`;
}

async function postEmail(
  template: string,
  to: string,
  data: Record<string, unknown>,
): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) return;
  try {
    await fetch(`${appUrl}/api/email/send`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-secret": secret },
      body: JSON.stringify({ template, to, data }),
    });
  } catch (err) {
    // Best-effort: a failed email must never affect the analysis result.
    console.error(`[notify] email ${template} failed: ${(err as Error)?.message}`);
  }
}

/** Is this the user's first saved (metered) report? */
async function isFirstSavedReport(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("usage_events")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "report_analysis");
  return (data ?? []).length <= 1;
}

/**
 * Send completion emails for an authenticated user:
 *  - always: `analysis-ready`
 *  - if longitudinal_storage consent AND first saved report: `report-saved`
 * Anonymous (session-only) reports get no email. Never throws.
 */
export async function sendCompletionEmails(
  supabase: SupabaseClient,
  report: CompletionReport,
  matches: ParameterMatch[],
): Promise<void> {
  try {
    if (!report.owner_id) return; // anon → no email

    // Look up the user's email (auth.users; not in profiles).
    let email: string | null = null;
    let name: string | null = null;
    try {
      const { data } = await supabase.auth.admin.getUserById(report.owner_id);
      email = data?.user?.email ?? null;
      name = (data?.user?.user_metadata?.display_name as string) ?? null;
    } catch {
      email = null;
    }
    if (!email) return;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    await postEmail("analysis-ready", email, {
      summary: summaryLine(matches),
      reportUrl: `${appUrl}/results/${report.id}`,
      name,
    });

    if (await hasLongitudinalConsent(supabase, report.owner_id)) {
      if (await isFirstSavedReport(supabase, report.owner_id)) {
        await postEmail("report-saved", email, { name });
      }
    }
  } catch (err) {
    console.error(`[notify] completion emails failed: ${(err as Error)?.message}`);
  }
}
