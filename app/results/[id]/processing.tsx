"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  computeStageIndex,
  decidePoll,
  POLL_INTERVAL_MS,
} from "@/lib/results/processing";

type View = "processing" | "failed" | "slow";

export function ProcessingScreen({ reportId }: { reportId: string }) {
  const t = useTranslations("processing");
  const router = useRouter();
  const [elapsed, setElapsed] = useState(0);
  const [view, setView] = useState<View>("processing");
  const statusRef = useRef<string>("queued");
  const mockFired = useRef(false);

  useEffect(() => {
    const start = Date.now();
    let stopped = false;

    async function poll(ms: number) {
      try {
        const res = await fetch(`/api/reports/${reportId}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          statusRef.current = data.status ?? statusRef.current;
        }
      } catch {
        /* transient — keep trying */
      }
      if (stopped) return;
      const decision = decidePoll(statusRef.current, ms, mockFired.current);
      if (decision === "complete") {
        stopped = true;
        router.replace(`/results/${reportId}`);
      } else if (decision === "failed") {
        setView("failed");
      } else if (decision === "timeout") {
        setView("slow");
      } else if (decision === "mock") {
        mockFired.current = true;
        void fetch(`/api/reports/${reportId}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mockComplete: true }),
        }).catch(() => {});
      }
    }

    const tick = setInterval(() => {
      if (stopped) return;
      const ms = Date.now() - start;
      setElapsed(ms);
      if (ms % POLL_INTERVAL_MS < 1000) void poll(ms);
    }, 1000);

    void poll(0);

    return () => {
      stopped = true;
      clearInterval(tick);
    };
  }, [reportId, router]);

  if (view === "failed") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-status-warn/10 text-status-warn">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
          {t("failedTitle")}
        </h1>
        <p className="mt-2 text-muted">{t("failedBody")}</p>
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

  const stage = computeStageIndex(elapsed);
  const stageText = t(`stage${stage + 1}` as "stage1");

  return (
    <div
      className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6"
      data-testid="processing-screen"
    >
      <div className="mx-auto h-2 w-56 overflow-hidden rounded-full bg-brand/10">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-brand" />
      </div>
      <p
        key={stage}
        data-testid="processing-stage"
        className="mt-6 animate-in fade-in font-serif text-xl text-ink"
      >
        {stageText}
      </p>
    </div>
  );
}
