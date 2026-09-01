"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import {
  decidePoll,
  resultsHref,
  statusStageKey,
  failureKey,
  failureTitleKey,
  TIMEOUT_MS,
  HARD_STOP_MS,
  POLL_INTERVAL_MS,
} from "@/lib/results/processing";

type View = "processing" | "failed" | "slow";

export function ProcessingScreen({
  reportId,
  processingHint = false,
}: {
  reportId: string;
  processingHint?: boolean;
}) {
  const t = useTranslations("processing");
  const router = useRouter();
  const [view, setView] = useState<View>("processing");
  const [status, setStatus] = useState<string>("queued");
  const [failureStage, setFailureStage] = useState<string | null>(null);

  useEffect(() => {
    const start = Date.now();
    let stopped = false;
    const supabase = createClient();

    // Apply a freshly-observed status (from realtime OR the polling backstop).
    function apply(newStatus: string, newFailureStage: string | null) {
      if (stopped) return;
      setStatus(newStatus);
      setFailureStage(newFailureStage);
      const decision = decidePoll(newStatus, Date.now() - start);
      if (decision === "complete" || decision === "review") {
        // Both navigate to the results route: 'complete' renders results, 'review'
        // renders the extraction-review step. PRESERVE the ?processing=true hint
        // (finding A) so an owned report whose session read is still racing shows
        // PROCESSING for a beat instead of a false "couldn't load" error; a
        // genuine cross-user visit carries no hint and still gets forbidden.
        stopped = true;
        router.replace(resultsHref(reportId, processingHint));
      } else if (decision === "failed") {
        setView("failed");
      } else if (decision === "stopped") {
        // Hard 5-minute stop: cease polling and show the check-back-later state.
        stopped = true;
        setView("slow");
      } else if (decision === "timeout") {
        setView("slow");
      }
    }

    async function poll() {
      try {
        const res = await fetch(`/api/reports/${reportId}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          apply(data.status ?? "queued", data.failureStage ?? null);
        }
      } catch {
        /* transient — the interval keeps trying */
      }
    }

    // Realtime: instant updates when RLS permits (authed owner). Anon/session
    // reports are covered by the polling backstop below (service-role GET).
    const channel = supabase
      .channel(`report-${reportId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "reports", filter: `id=eq.${reportId}` },
        (payload) => {
          const row = payload.new as { status?: string; failure_stage?: string | null };
          apply(row.status ?? "queued", row.failure_stage ?? null);
        },
      )
      .subscribe();

    const tick = setInterval(() => {
      if (stopped) return;
      const ms = Date.now() - start;
      // Hard 5-minute stop: stop polling entirely and show check-back-later,
      // even if the last poll never returned.
      if (ms >= HARD_STOP_MS) {
        stopped = true;
        setView("slow");
        clearInterval(tick);
        return;
      }
      if (ms >= TIMEOUT_MS) setView((v) => (v === "processing" ? "slow" : v));
      if (ms % POLL_INTERVAL_MS < 1000) void poll();
    }, 1000);

    void poll();

    return () => {
      stopped = true;
      clearInterval(tick);
      supabase.removeChannel(channel);
    };
  }, [reportId, router, processingHint]);

  if (view === "failed") {
    const isDocType = failureStage === "document_type";
    return (
      <div
        className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6"
        data-testid={isDocType ? "failed-document-type" : "failed-report"}
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-status-warn/10 text-status-warn">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
          {t(failureTitleKey(failureStage))}
        </h1>
        <p className="mt-2 text-muted" data-testid="failed-message">
          {t(failureKey(failureStage))}
        </p>
        <Link
          href="/upload"
          className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("tryAgain")}
        </Link>
      </div>
    );
  }

  if (view === "slow") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-2xl font-semibold text-ink">
          {t("slowTitle")}
        </h1>
        <p className="mt-2 text-muted">{t("slowBody")}</p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-md border border-hairline px-5 py-3 text-sm font-medium text-ink hover:bg-surface"
        >
          {t("checkLater")}
        </Link>
      </div>
    );
  }

  const stageText = t(statusStageKey(status));

  return (
    <div
      className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6"
      data-testid="processing-screen"
    >
      <div className="mx-auto h-2 w-56 overflow-hidden rounded-full bg-brand/10">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-brand" />
      </div>
      <p
        key={status}
        data-testid="processing-stage"
        className="mt-6 animate-in fade-in font-serif text-xl text-ink"
      >
        {stageText}
      </p>
    </div>
  );
}
