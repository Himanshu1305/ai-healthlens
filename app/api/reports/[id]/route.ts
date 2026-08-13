import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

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
    .select("id, owner_id, status, report_type, created_at")
    .eq("id", id)
    .maybeSingle();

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
    reportType: report.report_type,
    createdAt: report.created_at,
  });
}

/**
 * POST — mock completion for the narrated wait screen while the real pipeline is
 * not wired. Only advances queued/ocr → complete.
 * TODO: remove mock completion — the real pipeline will drive status updates.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const body = await request.json().catch(() => ({}));
  if (!body?.mockComplete) {
    return NextResponse.json({ error: "Unsupported" }, { status: 400 });
  }

  const service = createServiceClient();
  const { data: report } = await service
    .from("reports")
    .select("id, status, owner_id")
    .eq("id", id)
    .maybeSingle();
  if (!report) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // access control: owner-only for owned reports; anon reports open
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (report.owner_id && (!user || user.id !== report.owner_id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (report.status === "queued" || report.status === "ocr") {
    await service.from("reports").update({ status: "complete" }).eq("id", id);
  }
  return NextResponse.json({ ok: true });
}
