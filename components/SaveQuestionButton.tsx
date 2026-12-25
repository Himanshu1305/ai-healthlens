"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { saveQuestionAction } from "@/lib/questions/notebook-actions";

/** "Save" on a doctor question → adds it to the user's question notebook. */
export function SaveQuestionButton({ question, reportId }: { question: string; reportId: string | null }) {
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  if (state === "saved") {
    return (
      <Link href="/dashboard/questions" className="shrink-0 text-xs font-medium text-status-good hover:underline" data-testid="question-saved">
        Saved ✓
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await saveQuestionAction(question, reportId);
          setState(r.ok ? "saved" : "error");
        })
      }
      className="shrink-0 text-xs font-medium text-brand hover:underline disabled:opacity-60"
      data-testid="save-question"
    >
      {state === "error" ? "Try again" : pending ? "Saving…" : "Save"}
    </button>
  );
}
