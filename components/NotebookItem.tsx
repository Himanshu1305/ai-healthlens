"use client";

import { useTransition } from "react";
import { deleteQuestionAction, setQuestionDoneAction } from "@/lib/questions/notebook-actions";

/** One row of the question notebook: tick off / un-tick, or remove. */
export function NotebookItem({ id, question, done }: { id: string; question: string; done: boolean }) {
  const [pending, start] = useTransition();
  return (
    <li
      className="flex items-start gap-3 rounded-lg border border-hairline bg-surface p-3 text-sm"
      data-testid="notebook-item"
      data-done={done}
    >
      <input
        type="checkbox"
        checked={done}
        disabled={pending}
        onChange={(e) => start(async () => void (await setQuestionDoneAction(id, e.target.checked)))}
        aria-label={done ? "Mark as not asked yet" : "Mark as asked"}
        className="size-4 shrink-0 translate-y-0.5 accent-brand"
      />
      <span className={done ? "flex-1 text-muted line-through" : "flex-1 text-ink"}>{question}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => void (await deleteQuestionAction(id)))}
        className="shrink-0 text-xs text-muted hover:text-ink disabled:opacity-60"
        data-testid="notebook-delete"
      >
        Remove
      </button>
    </li>
  );
}
