"use client";

import { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { framingForContext, readPersonaContext } from "@/lib/context/persona";

/**
 * components/ContextFramingNote.tsx — NIGHT23 Task 34.
 *
 * Reads the session-only persona hint (if the visitor chose one on the homepage)
 * and renders a short, T2-safe framing line above the summary. It is purely
 * cosmetic tone-setting: if no hint is set, or storage is unavailable, it renders
 * nothing. No network, no PII, no diagnosis, no prediction.
 */
export function ContextFramingNote() {
  const [note, setNote] = useState<string>("");

  useEffect(() => {
    setNote(framingForContext(readPersonaContext()).note);
  }, []);

  if (!note) return null;

  return (
    <p
      data-testid="context-framing-note"
      className="flex items-start gap-2 rounded-lg border border-brand/20 bg-brand/5 p-3 text-sm text-ink/80"
    >
      <Compass className="size-4 shrink-0 translate-y-0.5 text-brand" aria-hidden />
      <span>{note}</span>
    </p>
  );
}
