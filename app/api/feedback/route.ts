/**
 * POST /api/feedback — thumbs + comments from reports and the /feedback page.
 * Anyone may send (guests too). Saved with the service role (the table has no
 * client access) and emailed to the founder. Abuse guard: at most 10 items per
 * browser IP (salted hash, never the raw IP) per hour.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { parseFeedback } from "@/lib/feedback/validate";
import { emailFeedback } from "@/lib/feedback/notify";
import { guestIpHash } from "@/lib/upload/rate-limit";

const FEEDBACK_PER_HOUR = 10;

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_body" }, { status: 400 });
  }
  const parsed = parseFeedback(raw);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const f = parsed.value;

  let userId: string | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  } catch {
    userId = null;
  }

  const service = createServiceClient();
  const ipHash = await guestIpHash(
    request.headers,
    process.env.RATE_LIMIT_IP_SALT ?? process.env.INTERNAL_API_SECRET,
  );
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await service
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if ((count ?? 0) >= FEEDBACK_PER_HOUR) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const row = {
    user_id: userId,
    report_id: f.reportId,
    kind: f.kind,
    rating: f.rating,
    message: f.message,
    page: f.page,
    locale: f.locale,
    email: f.email,
    ip_hash: ipHash,
  };
  let { error } = await service.from("feedback").insert(row);
  // An unknown/deleted report id must not lose the feedback itself.
  if (error && error.code === "23503") {
    ({ error } = await service.from("feedback").insert({ ...row, report_id: null }));
  }
  if (error) {
    console.error(`[feedback] insert failed: ${error.message}`);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }

  await emailFeedback(f, userId !== null);
  return NextResponse.json({ ok: true });
}
