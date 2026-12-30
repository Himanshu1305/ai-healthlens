"use client";

import { useState } from "react";
import { Copy, Check, Printer } from "lucide-react";

/** Copy / print buttons for the doctor questions (30 Dec 2026 beta feedback). */
export function QuestionsActions({
  questions,
  labels,
}: {
  questions: string[];
  labels: { copy: string; copied: string; print: string };
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const text = questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — nothing to do */
    }
  };
  const btn =
    "inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface";
  return (
    <div className="flex flex-wrap gap-2 print:hidden" data-testid="appt-questions-actions">
      <button type="button" onClick={copy} className={btn} data-testid="appt-copy">
        {copied ? <Check className="size-4 text-brand" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? labels.copied : labels.copy}
      </button>
      <button type="button" onClick={() => window.print()} className={btn} data-testid="appt-print">
        <Printer className="size-4" aria-hidden /> {labels.print}
      </button>
    </div>
  );
}
