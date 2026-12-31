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
import { requestLocalize } from "@/lib/results/localize-client";
import { MESSAGE_LOCALES } from "@/lib/i18n";

type View = "processing" | "failed" | "slow";

export function ProcessingScreen({
  reportId,
  processingHint = false,
}: {
  reportId: string;
  processingHint?: boolean;
}) {
  const t = useTranslations("processing");
  const d = useTranslations("documents");
  const [documentsSupported, setDocumentsSupported] = useState(false);
  const router = useRouter();
  const [view, setView] = useState<View>("processing");
  // 30 Dec 2026 — past 90 s we KEEP the progress screen and add a calm note.
  // Swapping it for "taking longer than usual" read as a failure while the
  // report was still on track (a 43-test report takes ~2 minutes).
  const [longWait, setLongWait] = useState(false);
  // 31 Dec 2026 (switch early_values) — values shown while the explanation is written.
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [status, setStatus] = useState<string>("queued");
  const [failureStage, setFailureStage] = useState<string | null>(null);

  useEffect(() => {
    const start = Date.now();
    let stopped = false;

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
        // Start writing the report in the reader's language now, so it is
        // ready sooner. Not awaited; the results page asks again if needed.
        const lang = document.cookie.match(/(?:^|;\s*)rmr_lang_pref=([a-z]+)/)?.[1];
        if (decision === "complete" && lang && MESSAGE_LOCALES.has(lang)) {
          void requestLocalize(reportId, lang).catch(() => {});
        }
        router.replace(resultsHref(reportId, processingHint));
      } else if (decision === "failed") {
        setView("failed");
      } else if (decision === "stopped") {
        // Hard 5-minute stop: cease polling and show the check-back-later state.
        stopped = true;
        setView("slow");
      } else if (decision === "timeout") {
        setLongWait(true);
      }
    }

    async function poll() {
      try {
        const res = await fetch(`/api/reports/${reportId}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setDocumentsSupported(!!data.documentsSupported);
          if (Array.isArray(data.preview)) setPreview(data.preview as PreviewRow[]);
          apply(data.status ?? "queued", data.failureStage ?? null);
        }
      } catch {
        /* transient — the interval keeps trying */
      }
    }

    // Realtime is an ENHANCEMENT (instant updates when RLS permits an authed
    // owner); the polling backstop below drives completion on its own. THE BUG
    // (UPLOADFIX): on the production client bundle the browser Supabase client
    // can be unbuildable — createBrowserClient throws "URL and API key are
    // required" when NEXT_PUBLIC_* weren't inlined at build — and that throw
    // crashed the whole processing screen into "We couldn't load this report" on
    // every upload. Realtime must NEVER be load-bearing: build it defensively and
    // fall back to polling-only. (The env is also fixed at build, next.config.ts.)
    let removeRealtime: (() => void) | null = null;
    try {
      const supabase = createClient();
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
      removeRealtime = () => supabase.removeChannel(channel);
    } catch (err) {
      // Loud but non-fatal — the poller still completes the report.
      console.warn(`[processing] realtime unavailable, using polling backstop: ${(err as Error)?.message}`);
    }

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
      if (ms >= TIMEOUT_MS) setLongWait(true);
      if (ms % POLL_INTERVAL_MS < 1000) void poll();
    }, 1000);

    void poll();

    return () => {
      stopped = true;
      clearInterval(tick);
      removeRealtime?.();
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
          {isDocType && documentsSupported ? d("failedTitle") : t(failureTitleKey(failureStage))}
        </h1>
        <p className="mt-2 text-muted" data-testid="failed-message">
          {isDocType && documentsSupported ? d("failedBody") : t(failureKey(failureStage))}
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
      {longWait && (
        <p data-testid="processing-long-wait" className="mt-3 text-sm text-muted">
          {t("longWait")}
        </p>
      )}
      {preview && preview.length > 0 && (
        <section data-testid="processing-preview" className="mt-10 text-left">
          <h2 className="font-serif text-lg font-semibold text-ink">{t("previewTitle")}</h2>
          <p className="mb-3 text-sm text-muted">{t("previewNote")}</p>
          {/* 31 Dec 2026 — the headline first: how many are in range, then the
              ones that need a look at the top of the list. */}
          {(() => {
            const comparable = preview.filter((r) => r.flag !== "unparsed").length;
            const out = preview.filter((r) => r.flag !== "normal" && r.flag !== "unparsed").length;
            return comparable > 0 ? (
              <p data-testid="processing-preview-summary" className="mb-3 text-sm font-medium text-ink">
                {t("previewSummary", { within: comparable - out, total: comparable, out })}
              </p>
            ) : null;
          })()}
          <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-white">
            {[...preview]
              .sort((a, b) => Number(isOut(b.flag)) - Number(isOut(a.flag)))
              .map((r, i) => {
              const out = isOut(r.flag);
              return (
                <li key={i} className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 text-ink" dir="ltr">
                    {r.name}
                  </span>
                  <span className="shrink-0 text-right" dir="ltr">
                    <span className={out ? "font-semibold text-amber-700" : "text-ink"}>
                      {r.value}
                      {r.unit ? ` ${r.unit}` : ""}
                    </span>
                    {r.range && <span className="block text-xs text-muted">{r.range}</span>}
                    {out && (
                      <span className="block text-xs font-medium text-amber-700" dir="auto">
                        {r.band
                          ? t("previewBand", { band: r.band })
                          : t(r.flag.endsWith("low") ? "previewBelow" : "previewAbove")}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

type PreviewRow = { name: string; value: string; unit: string | null; range: string | null; flag: string; band?: string };

function isOut(flag: string): boolean {
  return flag !== "normal" && flag !== "unparsed";
}
