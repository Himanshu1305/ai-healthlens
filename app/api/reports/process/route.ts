import { NextResponse, type NextRequest } from "next/server";
import { runAfterResponse } from "@/lib/run-after-response";
import { createServiceClient } from "@/lib/supabase/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST — MANUAL re-trigger for a stuck report ("reset and retry"). Day 9: the
 * pipeline moved to a Supabase Edge Function and normally auto-runs via the DB
 * webhook (0011_process_report_webhook.sql) on INSERT. This route no longer runs
 * ANY pipeline work itself. It resets a non-complete report to 'queued' and asks
 * the Edge Function to process it, then returns immediately.
 *
 * Guarded by INTERNAL_API_SECRET (the same shared secret the Edge Function and
 * the DB webhook use).
 */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { reportId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const reportId = body?.reportId;
  if (!reportId || !UUID_RE.test(reportId)) {
    return NextResponse.json({ error: "Invalid reportId" }, { status: 400 });
  }

  const service = createServiceClient();
  const { data: report } = await service
    .from("reports")
    .select("id, status")
    .eq("id", reportId)
    .maybeSingle();
  if (!report) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  // Never reprocess a completed report from this tool.
  if (report.status === "complete") {
    return NextResponse.json({ skipped: true, status: "complete" });
  }

  // Reset to queued so the Edge Function's idempotency guard admits it.
  await service
    .from("reports")
    .update({ status: "queued", failure_stage: null })
    .eq("id", reportId);

  // Ask the Edge Function to process it (fire-and-forget). The DB webhook does
  // NOT fire on this UPDATE (it is INSERT-only), so this is the sole trigger.
  const edgeUrl = edgeFunctionUrl();
  if (edgeUrl) {
    await runAfterResponse(
      fetch(edgeUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-secret": process.env.INTERNAL_API_SECRET ?? "",
        },
        body: JSON.stringify({ reportId }),
      }).catch((err) =>
        console.error(
          `[process] edge re-trigger failed report=${reportId}: ${(err as Error)?.message}`,
        ),
      ),
    );
  } else {
    console.error("[process] edge function URL not configured");
  }

  return NextResponse.json({ status: "processing" }, { status: 202 });
}

/** Derive the Edge Function URL from the Supabase project URL. */
function edgeFunctionUrl(): string | null {
  const base =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/functions/v1/process-report`;
}
