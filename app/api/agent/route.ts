import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getUserEntitlements } from "@/lib/plans/current";
import { loadAgentContext } from "@/lib/ai/agent-context";
import { runAgentTurn, AGENT_MESSAGE_CAP, type AgentTurn } from "@/lib/ai/agent";
import { callGeminiChat } from "@/lib/ai/providers/gemini";

/**
 * POST /api/agent — the Pro health agent. Server-gated: 401 unauthenticated,
 * 403 for a free user (A6) or a report the user does not own, 400 on a bad body.
 * The message cap (20 per user+report+UTC-day) is enforced SERVER-SIDE from a
 * usage-event count, so it cannot be reset by a fresh client session (A5 / 5.2).
 * The context is PII-stripped (loadAgentContext); the response is guardrail-scanned
 * before it is returned (lib/ai/agent).
 */
function startOfUtcDayISO(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Pro gate FIRST — a free user gets 403 with NO model call (A6).
  const entitlements = await getUserEntitlements(supabase, user.id);
  if (!entitlements.assistant) {
    return NextResponse.json({ error: "pro_required" }, { status: 403 });
  }

  let body: { reportId?: string; message?: string; history?: unknown; langPref?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const reportId = String(body.reportId ?? "");
  const message = String(body.message ?? "").slice(0, 800);
  // NIGHT4 — server-validated language preference (never free-text). Unsupported or
  // unset → undefined → Meera answers in English exactly as before.
  const SUPPORTED_LANGS = new Set(["hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"]);
  const langPref =
    body.langPref && SUPPORTED_LANGS.has(String(body.langPref)) ? String(body.langPref) : undefined;
  if (!reportId || !message.trim()) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const history: AgentTurn[] = Array.isArray(body.history)
    ? (body.history as unknown[])
        .filter((t): t is AgentTurn => {
          const o = t as { role?: unknown; content?: unknown };
          return (o?.role === "user" || o?.role === "assistant") && typeof o.content === "string";
        })
        .slice(-20)
    : [];

  // Ownership + context (owner-scoped; family reports carry the holder's owner_id).
  const ctxResult = await loadAgentContext(supabase, user.id, reportId);
  if (!ctxResult.ok || !ctxResult.context) {
    return NextResponse.json({ error: "not_available" }, { status: ctxResult.status ?? 404 });
  }

  // Server-side rate cap: count today's agent messages for this user across ALL
  // reports (10 per user per UTC day — not per report), recorded in the append-only
  // audit_log so a fresh client session can't reset it. Resets at midnight UTC.
  const service = createServiceClient();
  let used = 0;
  try {
    const { count } = await service
      .from("audit_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("action", "agent_message")
      .gte("created_at", startOfUtcDayISO());
    used = count ?? 0;
  } catch {
    used = 0; // never block on a metering hiccup
  }
  if (used >= AGENT_MESSAGE_CAP) {
    return NextResponse.json({
      message:
        "You've reached your questions for today — they reset tomorrow. Save any others for your doctor; your results are all saved above.",
      refused: false,
      capped: true,
      remaining: 0,
    });
  }

  // Run the turn (buffered + guardrail-scanned). Token usage is captured for the
  // cost log (5.4) without ever logging content.
  let tokensIn = 0;
  let tokensOut = 0;
  const result = await runAgentTurn(ctxResult.context, history, message, async (system, userPrompt) => {
    const r = await callGeminiChat(system, userPrompt);
    tokensIn = r.tokensIn;
    tokensOut = r.tokensOut;
    return r.text;
  }, langPref);

  console.log(`[agent] tokens in=${tokensIn} out=${tokensOut} params=${ctxResult.context.parameters.length} refused=${result.refused} user=${user.id.slice(0, 8)}`);

  // Record the message — this append-only row is what the cap counts.
  try {
    await service.from("audit_log").insert({
      user_id: user.id,
      action: "agent_message",
      table_name: "reports",
      target_id: user.id,
      metadata: { report_id: reportId, tokens_in: tokensIn, tokens_out: tokensOut, refused: result.refused },
    });
  } catch {
    /* ignore metering failures */
  }

  return NextResponse.json({
    message: result.message,
    refused: result.refused,
    remaining: Math.max(0, AGENT_MESSAGE_CAP - used - 1),
  });
}
