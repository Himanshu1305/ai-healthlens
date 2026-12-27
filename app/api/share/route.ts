import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { brand } from "@/lib/brand";
import { loadDocumentTypes } from "@/lib/documents/store";
import { shareLinkExpiry, buildShareUrl, whatsappShareMessage } from "@/lib/share/token";

/**
 * POST /api/share — NIGHT5 Task 20. The report owner generates a time-limited (72h)
 * read-only share link for a doctor. Owner-only. Dormant-safe: if the shared_links
 * table has not been created yet (manual DDL — NOTES_SHARED_LINKS.sql), it returns a
 * clear error instead of crashing. No user identifier is stored beyond the report id.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  let body: { reportId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const reportId = String(body.reportId ?? "");
  if (!reportId) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const service = createServiceClient();
  // Owner-only: the requester must own the report being shared.
  const { data: report } = await service
    .from("reports")
    .select("id, owner_id, status")
    .eq("id", reportId)
    .maybeSingle();
  if (!report || report.owner_id !== user.id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (report.status !== "complete") {
    return NextResponse.json({ error: "not_ready" }, { status: 409 });
  }

  // The read-only share page renders lab values only.
  if ((await loadDocumentTypes(service, [reportId])).size) {
    return NextResponse.json({ error: "not_a_lab_report" }, { status: 409 });
  }

  const nowISO = new Date().toISOString();
  const expiresAt = shareLinkExpiry(nowISO);
  let token: string;
  try {
    const { data, error } = await service
      .from("shared_links")
      .insert({ report_id: reportId, expires_at: expiresAt })
      .select("token")
      .single();
    if (error || !data?.token) throw error ?? new Error("no token");
    token = data.token as string;
  } catch (err) {
    // Table not yet created (manual DDL pending) or a transient failure — never crash.
    console.error(`[share] could not create link for report ${reportId}: ${String(err)}`);
    return NextResponse.json(
      { error: "share_unavailable", message: "Sharing isn't available just now — please try again later." },
      { status: 503 },
    );
  }

  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = buildShareUrl(base, token);
  return NextResponse.json({ token, url, whatsappUrl: whatsappShareMessage(url), expiresAt });
}
