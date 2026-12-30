/**
 * POST /api/cron/daily-report — the founder's daily email (failed reports with
 * reasons, feedback, AI spend, sign-ups). Called once a day by pg_cron
 * (migration 0037) with the internal secret; nothing else can call it.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { send } from "@/lib/email/send";
import { founderEmail } from "@/lib/feedback/notify";
import { dailyReportHtml, dailyReportSubject, type DailyFeedbackRow, type DailyReportRow } from "@/lib/feedback/daily-report";
import { dailyBudgetUsd } from "@/lib/ai/budget";

export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-internal-secret");
  if (!secret || !process.env.INTERNAL_API_SECRET || secret !== process.env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const service = createServiceClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [reports, feedback, signups] = await Promise.all([
    service
      .from("reports")
      .select("id,status,failure_stage,input_kind,cost_usd,created_at,owner_id")
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(2000),
    service
      .from("feedback")
      .select("created_at,kind,rating,message,report_id,page,email")
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(500),
    service.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  if (reports.error) {
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }

  // 31 Dec 2026 — other-language versions cost money too (migration 0039).
  let languageSpendUsd = 0;
  try {
    const loc = await service.from("analysis_localizations").select("cost_usd").gte("created_at", since).limit(5000);
    if (!loc.error && Array.isArray(loc.data)) {
      languageSpendUsd = loc.data.reduce((a, r) => a + (Number((r as { cost_usd: unknown }).cost_usd) || 0), 0);
    }
  } catch {
    /* reports only */
  }
  const data = {
    languageSpendUsd,
    reports: (reports.data ?? []) as DailyReportRow[],
    feedback: (feedback.data ?? []) as DailyFeedbackRow[],
    signups: signups.count ?? 0,
    budgetUsd: dailyBudgetUsd(),
  };
  const res = await send({
    to: founderEmail(),
    subject: dailyReportSubject(data),
    html: dailyReportHtml(data),
    template: "founder-daily-report",
  });
  // The send error (e.g. "no_api_key") is returned so a failed run can be
  // diagnosed from net._http_response; this route is internal-only.
  return NextResponse.json({
    ok: res.success,
    emailError: res.success ? undefined : res.error,
    reports: data.reports.length,
    feedback: data.feedback.length,
  });
}
