"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * DoctorSummaryButton — downloads the doctor-visit summary PDF for a report.
 * Rendered only for entitled (Pro) users; free users see the LockedSection
 * around it instead. On a render failure the API returns a clear error (never
 * HTML), which we surface calmly rather than downloading a broken file.
 */
export function DoctorSummaryButton({ reportId }: { reportId: string }) {
  const g = useTranslations("gating");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function onClick() {
    if (state === "loading") return;
    setState("loading");
    try {
      const res = await fetch(`/api/reports/${reportId}/doctor-summary`);
      if (!res.ok) {
        setState("error");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "for-your-doctor.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={state === "loading"}
        data-testid="doctor-pdf-button"
        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-base font-medium text-brand-foreground hover:opacity-95 disabled:opacity-60"
      >
        <FileDown className="size-4" aria-hidden />
        {state === "loading" ? g("pdfBuilding") : g("pdfCta")}
      </button>
      {state === "error" && (
        <p className="mb-0 pt-2 text-sm text-status-warn" data-testid="doctor-pdf-error">
          {g("pdfError")}
        </p>
      )}
    </div>
  );
}
