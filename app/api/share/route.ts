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
 *
 * Dec 2026 — `purpose: "card"` issues the token behind the shareable summary image.
 * Owned report: owner only, as above. Unowned (anonymous) report: whoever can view
 * it may make its card. Either way the caller gets ONLY the token, used to draw the
 * image — never a link to the full results (29 Dec review: a WhatsApp message must
 * not carry a link to someone's results). A new card-only token lives 15 minutes;
 * an unexpired link for the report is reused instead of adding a row per tap.
 */
/** A card-only token is needed just long enough to draw the image. */
const CARD_TOKEN_MINUTES = 15;

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let body: { reportId?: string; purpose?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const forCard = body?.purpose === "card";
  if (!user && !forCard) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const reportId = String(body?.reportId ?? "");
  if (!reportId) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const service = createServiceClient();
  // Owner-only: the requester must own the report being shared.
  const { data: report } = await service
    .from("reports")
    .select("id, owner_id, status")
    .eq("id", reportId)
    .maybeSingle();
  const isOwner = !!user && report?.owner_id === user.id;
  const allowed = !!report && (isOwner || (forCard && !report.owner_id));
  if (!allowed) {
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
  let expiresAt = forCard
    ? new Date(Date.parse(nowISO) + CARD_TOKEN_MINUTES * 60_000).toISOString()
    : shareLinkExpiry(nowISO);
  let token: string | undefined;
  try {
    if (forCard) {
      const soon = new Date(Date.now() + 3600 * 1000).toISOString();
      const { data: existing } = await service
        .from("shared_links")
        .select("token, expires_at")
        .eq("report_id", reportId)
        .gt("expires_at", soon)
        .order("expires_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing?.token) {
        token = existing.token as string;
        expiresAt = existing.expires_at as string;
      }
    }
    if (!token) {
      const { data, error } = await service
        .from("shared_links")
        .insert({ report_id: reportId, expires_at: expiresAt })
        .select("token")
        .single();
      if (error || !data?.token) throw error ?? new Error("no token");
      token = data.token as string;
    }
  } catch (err) {
    // Table not yet created (manual DDL pending) or a transient failure — never crash.
    console.error(`[share] could not create link for report ${reportId}: ${String(err)}`);
    return NextResponse.json(
      { error: "share_unavailable", message: "Sharing isn't available just now — please try again later." },
      { status: 503 },
    );
  }

  // The card never comes with a link to the results, for owners too.
  if (forCard || !isOwner) return NextResponse.json({ token, expiresAt });

  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = buildShareUrl(base, token);
  return NextResponse.json({ token, url, whatsappUrl: whatsappShareMessage(url), expiresAt });
}
