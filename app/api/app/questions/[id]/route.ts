/** Tick off or remove one saved question. */
import { NextResponse } from "next/server";
import { appError, appOptions, appRoute, UUID_RE } from "@/lib/app-api/route";

export const OPTIONS = appOptions;
type P = { id: string };

export const PATCH = appRoute<P>(async (request, { user, supabase, params }) => {
  const b = (await request.json().catch(() => null)) as { done?: unknown } | null;
  if (!UUID_RE.test(params.id) || typeof b?.done !== "boolean") return appError("invalid", 400);
  const { error } = await supabase
    .from("saved_questions")
    .update({ done: b.done, done_at: b.done ? new Date().toISOString() : null })
    .eq("id", params.id)
    .eq("owner_id", user.id);
  if (error) throw new Error("question update failed");
  return NextResponse.json({ ok: true });
});

export const DELETE = appRoute<P>(async (_request, { user, supabase, params }) => {
  if (!UUID_RE.test(params.id)) return appError("invalid", 400);
  const { error } = await supabase.from("saved_questions").delete().eq("id", params.id).eq("owner_id", user.id);
  if (error) throw new Error("question delete failed");
  return NextResponse.json({ ok: true });
});
