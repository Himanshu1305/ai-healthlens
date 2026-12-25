"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isUuid, normaliseQuestion } from "@/lib/questions/notebook";

/**
 * Server actions for the question notebook. Every write runs as the signed-in
 * user through the RLS-protected client (owner_id = auth.uid()), so a user can
 * only ever touch their own rows.
 */

export interface NotebookResult {
  ok: boolean;
  error?: "signin" | "invalid" | "failed";
}

export async function saveQuestionAction(question: string, reportId: string | null): Promise<NotebookResult> {
  const q = normaliseQuestion(question);
  if (!q) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "signin" };
  const { error } = await supabase.from("saved_questions").upsert(
    { owner_id: user.id, question: q, report_id: isUuid(reportId) ? reportId : null },
    { onConflict: "owner_id,question", ignoreDuplicates: true },
  );
  if (error) return { ok: false, error: "failed" };
  revalidatePath("/dashboard/questions");
  return { ok: true };
}

export async function setQuestionDoneAction(id: string, done: boolean): Promise<NotebookResult> {
  if (!isUuid(id)) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "signin" };
  const { error } = await supabase
    .from("saved_questions")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("owner_id", user.id);
  if (error) return { ok: false, error: "failed" };
  revalidatePath("/dashboard/questions");
  return { ok: true };
}

export async function deleteQuestionAction(id: string): Promise<NotebookResult> {
  if (!isUuid(id)) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "signin" };
  const { error } = await supabase.from("saved_questions").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return { ok: false, error: "failed" };
  revalidatePath("/dashboard/questions");
  return { ok: true };
}
