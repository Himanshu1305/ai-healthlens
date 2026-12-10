/**
 * app/api/reports/[id]/confirm-review/route.ts — MULTIPAGE Part B, Phase 9.
 *
 * The user has reviewed the extracted values and pressed "these look right"
 * (optionally correcting some). This route:
 *   1. verifies ownership of a review-paused report,
 *   2. applies the user's value corrections to the stored candidates,
 *   3. recomputes each corrected row's flag IN CODE via the FROZEN flagging
 *      (the user can never set a flag directly — 9.4),
 *   4. records that the value was user-corrected (9.3),
 *   5. re-triggers the Edge Function's `analyze` stage to finish the report.
 *
 * Corrections are the USER's and are analysed as such — the corrected value is
 * what gets analysed (9.3). A non-numeric correction is rejected (the value stays
 * as extracted). No flag, and nothing else, is ever taken from the client.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { runAfterResponse } from "@/lib/run-after-response";
import {
  applyReviewCorrections,
  type ReviewCorrection,
  type ReviewMatch,
} from "@/lib/review/apply";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ReviewCandidates {
  matches: ReviewMatch[];
  visionUsage?: unknown;
}

export async function POST(
  request: NextRequest,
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
  const { data: report } = await service
    .from("reports")
    .select("id, owner_id, status, review_candidates")
    .eq("id", id)
    .maybeSingle();

  if (!report)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  // Owner-checked (anon reports — owner_id null — are open to the session that holds them).
  if (report.owner_id && (!user || user.id !== report.owner_id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (report.status !== "review") {
    // Idempotent: a report already past review is a no-op, not an error.
    return NextResponse.json({ status: report.status }, { status: 200 });
  }

  const candidates = report.review_candidates as ReviewCandidates | null;
  const matches = candidates?.matches ?? [];
  if (!matches.length) {
    return NextResponse.json({ error: "no_candidates" }, { status: 409 });
  }

  let body: { corrections?: ReviewCorrection[] };
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const corrections = Array.isArray(body?.corrections) ? body.corrections : [];

  // Apply corrections in code: value + frozen-flag recompute + user-corrected mark.
  const { matches: corrected } = applyReviewCorrections(matches, corrections);

  await service
    .from("reports")
    .update({ review_candidates: { ...candidates, matches: corrected } })
    .eq("id", id);

  // Re-trigger the Edge Function's analyze stage (fire-and-forget) to finish the
  // report with the confirmed/corrected values.
  const edgeUrl = edgeFunctionUrl();
  if (edgeUrl) {
    await runAfterResponse(
      fetch(edgeUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-secret": process.env.INTERNAL_API_SECRET ?? "",
        },
        body: JSON.stringify({ reportId: id, stage: "analyze" }),
      }).catch((err) =>
        console.error(
          `[confirm-review] edge analyze trigger failed report=${id}: ${(err as Error)?.message}`,
        ),
      ),
    );
  } else {
    console.error("[confirm-review] edge function URL not configured");
  }

  return NextResponse.json({ status: "analyzing" }, { status: 202 });
}

function edgeFunctionUrl(): string | null {
  const base =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/functions/v1/process-report`;
}
