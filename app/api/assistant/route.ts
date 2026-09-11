import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { hasAiChatConsent } from "@/lib/ai/assistant-consent";
import { getUserEntitlements, getUserPlan } from "@/lib/plans/current";
import { effectivePlanLabel } from "@/lib/upload/gate";
import { loadAssistantContext } from "@/lib/ai/assistant-context";
import {
  runAssistant,
  assistantAvailable,
  type AssistantIntent,
} from "@/lib/ai/assistant";
import { callGeminiText } from "@/lib/ai/providers/gemini";

const VALID_INTENTS: AssistantIntent[] = [
  "explain_simpler",
  "trend_question",
  "doctor_questions",
];

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Gate 1 (Session B): the assistant is a Pro feature. Check the ENTITLEMENT
  // BEFORE anything else — a free user must get a 402 with NO model call.
  const entitlements = await getUserEntitlements(supabase, user.id);
  if (!entitlements.assistant) {
    const plan = await getUserPlan(supabase, user.id);
    return NextResponse.json(
      { error: "assistant_locked", plan: effectivePlanLabel(plan) },
      { status: 402 },
    );
  }

  // Gate 2: ai_chat consent applies ON TOP of the entitlement — being paid does
  // NOT bypass consent. Still no model call without consent.
  const consent = await hasAiChatConsent(supabase, user.id);
  if (!assistantAvailable(consent)) {
    return NextResponse.json({ error: "consent_required" }, { status: 403 });
  }

  let body: {
    reportId?: string;
    question?: string;
    intent?: string;
    targetParameter?: string;
    langPref?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const reportId = String(body.reportId ?? "");
  const question = String(body.question ?? "").slice(0, 500);
  const intent =
    body.intent && VALID_INTENTS.includes(body.intent as AssistantIntent)
      ? (body.intent as AssistantIntent)
      : undefined;
  const targetParameter = body.targetParameter ? String(body.targetParameter) : undefined;
  // Session 4 Task 2.4 — the reader's remembered language preference, allowlisted.
  const SUPPORTED_LANGS = new Set(["hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"]);
  const langPref =
    body.langPref && SUPPORTED_LANGS.has(String(body.langPref)) ? String(body.langPref) : undefined;

  if (!reportId || !question) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const context = await loadAssistantContext(supabase, user.id, reportId);
  const result = await runAssistant(
    { question, intent, targetParameter, context, langPref },
    callGeminiText,
  );

  // Meter usage (best-effort, never blocks the response).
  try {
    const service = createServiceClient();
    await service.from("usage_events").insert({
      user_id: user.id,
      event_type: "ai_chat",
      metadata: { intent: result.intent, refused: result.refused },
    });
  } catch {
    /* ignore metering failures */
  }

  return NextResponse.json({
    message: result.message,
    refused: result.refused,
    intent: result.intent,
  });
}
