import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { brand } from "@/lib/brand";
import { NotebookItem } from "@/components/NotebookItem";
import { PrintButton } from "@/components/PrintButton";
import { sortNotebook, type SavedQuestion } from "@/lib/questions/notebook";

// Authenticated app page → never indexed and excluded from the sitemap/llms.txt.
export const metadata: Metadata = {
  title: `Questions for your doctor | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function QuestionNotebookPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard%2Fquestions");

  const { data } = await supabase
    .from("saved_questions")
    .select("id, question, done, report_id, created_at, done_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const { open, done } = sortNotebook((data ?? []) as SavedQuestion[]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6" data-testid="question-notebook">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">Questions for your doctor</h1>
      <p className="mt-3 text-muted">
        Save questions from any report, take this list to your next visit, and tick each one off once you have asked it.
      </p>

      {open.length === 0 && done.length === 0 ? (
        <div className="mt-8 rounded-lg border border-hairline bg-surface p-5 text-sm text-muted" data-testid="notebook-empty">
          No saved questions yet. Open any report, go to the <strong>For your doctor</strong> tab, and tap{" "}
          <strong>Save</strong> next to a question.{" "}
          <Link href="/dashboard" className="text-brand underline underline-offset-4">
            Go to your reports
          </Link>
        </div>
      ) : (
        <>
          <section className="mt-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-ink">To ask ({open.length})</h2>
              {open.length > 0 && <PrintButton />}
            </div>
            {open.length === 0 ? (
              <p className="mt-3 text-sm text-muted">All asked. Nice work.</p>
            ) : (
              <ul className="mt-3 space-y-2" data-testid="notebook-open">
                {open.map((q) => (
                  <NotebookItem key={q.id} id={q.id} question={q.question} done={false} />
                ))}
              </ul>
            )}
          </section>
          {done.length > 0 && (
            <section className="mt-10">
              <h2 className="font-serif text-xl font-semibold text-ink">Asked ({done.length})</h2>
              <ul className="mt-3 space-y-2" data-testid="notebook-done">
                {done.map((q) => (
                  <NotebookItem key={q.id} id={q.id} question={q.question} done />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <p className="mt-10 text-xs text-muted">
        These questions are for a conversation with your doctor. They are not medical advice.
      </p>
    </div>
  );
}
