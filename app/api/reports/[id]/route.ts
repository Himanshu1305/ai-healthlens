import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { documentsAvailable } from "@/lib/documents/store";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET — status polling. Owner-checked; anon reports (owner_id null) are open. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const service = createServiceClient();
  const { data: report, error } = await service
    .from("reports")
    .select("id, owner_id, status, failure_stage, report_type, created_at")
    .eq("id", id)
    .maybeSingle();
  // 31 Dec 2026 — values readable while the explanation is written (switch
  // early_values). Separate read so a missing column never breaks polling.
  let preview: unknown = null;
  if (report && report.status === "analyzing") {
    const pv = await service.from("reports").select("preview").eq("id", id).maybeSingle();
    if (!pv.error) preview = (pv.data as { preview?: unknown } | null)?.preview ?? null;
  }

  if (error) {
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
  if (!report) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (report.owner_id && (!user || user.id !== report.owner_id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    status: report.status,
    failureStage: report.failure_stage ?? null,
    reportType: report.report_type,
    createdAt: report.created_at,
    ...(Array.isArray(preview) && preview.length > 0 ? { preview } : {}),
    // Only for a rejected upload: which "not recognised" wording is truthful.
    ...(report.failure_stage === "document_type"
      ? { documentsSupported: await documentsAvailable(service) }
      : {}),
  });
}
