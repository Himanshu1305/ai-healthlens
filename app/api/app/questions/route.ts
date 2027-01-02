/** The doctor-visit notebook. Every read and write runs as the user (RLS). */
import { NextResponse } from "next/server";
import { appError, appOptions, appRoute, loadOwnReport } from "@/lib/app-api/route";
import { normaliseQuestion } from "@/lib/questions/notebook";

export const OPTIONS = appOptions;

export const GET = appRoute(async (_request, { user, supabase }) => {
  const { data, error } = await supabase
    .from("saved_questions")
    .select("id, question, done, report_id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("questions lookup failed");
  return NextResponse.json({
    questions: (data ?? []).map((q) => ({ id: q.id, question: q.question, done: q.done, reportId: q.report_id })),
  });
});

export const POST = appRoute(
  async (request, { user, supabase, service }) => {
    const b = (await request.json().catch(() => null)) as { question?: unknown; reportId?: unknown } | null;
    const question = typeof b?.question === "string" ? normaliseQuestion(b.question) : null;
    if (!question) return appError("invalid", 400);
    const own = typeof b?.reportId === "string" ? await loadOwnReport<{ id: string; owner_id: string | null }>(service, user.id, b.reportId, "id, owner_id") : null;
    const { error } = await supabase
      .from("saved_questions")
      .upsert({ owner_id: user.id, question, report_id: own?.id ?? null }, { onConflict: "owner_id,question", ignoreDuplicates: true });
    if (error) throw new Error("question save failed");
    return NextResponse.json({ ok: true }, { status: 201 });
  },
  { consent: true },
);
