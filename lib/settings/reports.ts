/**
 * lib/settings/reports.ts — delete a single report (owner-checked cascade).
 *
 * Deleting one report must remove ONLY that report and its derived rows
 * (report_parameters, analyses), never touch another report, and only ever act
 * on a report the caller owns. Pure ownership check + a service-role cascade.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { removeReportFiles } from "@/lib/storage/intake-files";

/** A report may be deleted only by its owner. */
export function canDeleteReport(
  reportOwnerId: string | null | undefined,
  userId: string,
): boolean {
  return !!reportOwnerId && reportOwnerId === userId;
}

export type DeleteReportResult = "deleted" | "not_found" | "forbidden";

/**
 * Delete a report and its derived rows after confirming ownership. Uses a
 * service-role client so the cascade is not blocked by RLS, but re-checks the
 * owner in code first — never trust the client-supplied id alone.
 */
export async function deleteReport(
  admin: SupabaseClient,
  userId: string,
  reportId: string,
): Promise<DeleteReportResult> {
  const { data: report } = await admin
    .from("reports")
    .select("id, owner_id")
    .eq("id", reportId)
    .maybeSingle();

  if (!report) return "not_found";
  if (!canDeleteReport((report as { owner_id: string | null }).owner_id, userId)) {
    return "forbidden";
  }

  // Remove derived rows first, then the report. Scoped strictly to this id.
  // Jan 2027 — also remove any uploaded file still in storage.
  await removeReportFiles(admin, userId, reportId);
  await admin.from("report_parameters").delete().eq("report_id", reportId);
  await admin.from("analyses").delete().eq("report_id", reportId);
  await admin.from("reports").delete().eq("id", reportId);
  return "deleted";
}
