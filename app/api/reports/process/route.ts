import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { runPipeline } from "@/lib/pipeline/run";
import { sendCompletionEmails } from "@/lib/pipeline/notify";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST — trigger the report pipeline. Called by the Queue consumer, or directly
 * (self-call) for local testing without a provisioned Cloudflare Queue.
 *
 * Guarded by INTERNAL_API_SECRET. Runs the pipeline fire-and-forget so the
 * caller returns immediately; status is observed via the polling / realtime UI.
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
  // Idempotent: only 'queued' reports are (re)processed.
  if (report.status !== "queued") {
    return NextResponse.json({ skipped: true, status: report.status });
  }

  void runPipeline(reportId, {
    // Fire-and-forget post-completion emails (never affects the pipeline result).
    onComplete: (supabase, report, info) =>
      sendCompletionEmails(supabase, report, info.matches),
  }).catch((err) =>
    console.error(`[process] pipeline error report=${reportId}: ${(err as Error)?.message}`),
  );

  return NextResponse.json({ status: "processing" }, { status: 202 });
}
