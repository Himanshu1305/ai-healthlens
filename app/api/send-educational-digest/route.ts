import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canAccessAdmin } from "@/lib/admin/access";
import {
  runEducationalDigest,
  digestContentViolations,
  type DigestOutcome,
  type EducationalDigestContent,
} from "@/lib/email/educational-digest";
import { EDUCATIONAL_EMAIL_COLUMN } from "@/lib/profile/notifications";

/**
 * POST /api/send-educational-digest — NIGHT6 Task 10 (Part D). Admin-only,
 * manual trigger for the educational digest (the content-cron workflow only
 * generates keyword briefs today, so this endpoint is the hook it — or a founder —
 * can call once content is approved).
 *
 * Auth: an `x-internal-secret` header equal to INTERNAL_API_SECRET (automation),
 * OR a signed-in account whose profile plan is 'admin' (lib/admin/access). Anyone
 * else → 401/403 with no hint.
 *
 * Body: { content: {subject, headline, body, bodyHtml}, userIds?: string[],
 *         dryRun?: boolean }. Without userIds it targets opted-in profiles
 * (preference true or NULL), capped per call. dryRun counts recipients and sends
 * nothing. Every send goes through sendEducationalDigest's own opt-in check.
 */
const MAX_PER_CALL = 500;

async function authorised(request: NextRequest): Promise<"ok" | 401 | 403> {
  const secret = request.headers.get("x-internal-secret");
  if (secret && process.env.INTERNAL_API_SECRET && secret === process.env.INTERNAL_API_SECRET) return "ok";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 401;
  const { data } = await supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  return canAccessAdmin((data as { plan?: string } | null)?.plan) ? "ok" : 403;
}

function isContent(c: unknown): c is EducationalDigestContent {
  const x = c as Record<string, unknown> | null;
  return !!x && ["subject", "headline", "body", "bodyHtml"].every((k) => typeof x[k] === "string" && (x[k] as string).trim().length > 0);
}

export async function POST(request: NextRequest) {
  const auth = await authorised(request);
  if (auth !== "ok") return NextResponse.json({ error: auth === 401 ? "unauthenticated" : "forbidden" }, { status: auth });

  let payload: { content?: unknown; userIds?: unknown; dryRun?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!isContent(payload.content)) return NextResponse.json({ error: "bad_content" }, { status: 400 });
  const content = payload.content;
  if (digestContentViolations(content).length > 0) {
    return NextResponse.json({ error: "content_fails_t2" }, { status: 422 });
  }

  const service = createServiceClient();
  let userIds: string[];
  if (Array.isArray(payload.userIds)) {
    userIds = payload.userIds.filter((u): u is string => typeof u === "string").slice(0, MAX_PER_CALL);
  } else {
    const { data, error } = await service
      .from("profiles")
      .select("id")
      .or(`${EDUCATIONAL_EMAIL_COLUMN}.is.null,${EDUCATIONAL_EMAIL_COLUMN}.eq.true`)
      .limit(MAX_PER_CALL);
    if (error) return NextResponse.json({ error: "not_provisioned" }, { status: 503 });
    userIds = (data ?? []).map((r) => (r as { id: string }).id);
  }

  if (payload.dryRun === true) return NextResponse.json({ dryRun: true, recipients: userIds.length });

  const outcomes: Record<DigestOutcome, number> = {
    sent: 0, opted_out: 0, not_provisioned: 0, no_email: 0, blocked_content: 0, not_configured: 0, failed: 0,
  };
  for (const id of userIds) outcomes[await runEducationalDigest(id, content, { service })]++;
  return NextResponse.json({ recipients: userIds.length, outcomes });
}
