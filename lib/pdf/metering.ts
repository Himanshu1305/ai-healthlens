/**
 * lib/pdf/metering.ts — record a doctor-PDF generation.
 *
 * Written ONLY after a successful render, so a failed render (which returns
 * early) records nothing. The usage_events row is idempotent per
 * (user, report, month) via a partial unique index (migration 0013), so a retry
 * or a repeat generation in the same month never duplicates the metering row.
 * The audit_log entry is append-only history.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export function periodMonth(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Record one doctor-PDF generation: a metered usage_events row + an audit_log
 * entry, EXACTLY ONCE per (user, report, month). Check-then-insert; the partial
 * unique index (migration 0013) is the backstop against a concurrent race — a
 * duplicate insert simply errors and is swallowed. Never throws — metering must
 * not fail the download.
 */
export async function recordDoctorPdfUsage(
  service: SupabaseClient,
  args: { userId: string; reportId: string; month?: string },
): Promise<void> {
  const period = args.month ?? periodMonth();
  try {
    const { data: existing } = await service
      .from("usage_events")
      .select("id")
      .eq("user_id", args.userId)
      .eq("report_id", args.reportId)
      .eq("period_month", period)
      .eq("kind", "doctor_pdf")
      .limit(1);
    if (existing && existing.length > 0) return; // already metered — idempotent

    const { error: insErr } = await service.from("usage_events").insert({
      user_id: args.userId,
      kind: "doctor_pdf",
      report_id: args.reportId,
      period_month: period,
    });
    if (insErr) return; // unique-index race lost — the other writer metered it

    await service.from("audit_log").insert({
      user_id: args.userId,
      action: "doctor_pdf_generated",
      table_name: "reports",
      metadata: { report_id: args.reportId },
    });
  } catch {
    /* metering is best-effort — never block the download */
  }
}
