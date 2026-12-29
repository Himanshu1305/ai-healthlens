"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ThumbsDown, ThumbsUp } from "lucide-react";

/**
 * "Was this explanation helpful?" — 👍 / 👎 on every report, with an optional
 * comment ("What was wrong?" after 👎). Saved via POST /api/feedback, which
 * also emails the founder. Works for guests too.
 */
export function ReportFeedback({ reportId }: { reportId: string }) {
  const t = useTranslations("feedback");
  const locale = useLocale();
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(r: "up" | "down", msg: string) {
    setState("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "report",
          reportId,
          rating: r,
          message: msg.trim() || undefined,
          page: typeof window !== "undefined" ? window.location.pathname : undefined,
          locale,
        }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p data-testid="report-feedback-thanks" data-print-hide className="rounded-xl border border-hairline bg-surface px-4 py-3 text-sm text-ink">
        {t("thanks")}
      </p>
    );
  }

  const btn =
    "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors";
  return (
    <section
      data-testid="report-feedback"
      data-print-hide
      className="space-y-3 rounded-xl border border-hairline bg-surface px-4 py-4"
    >
      <p className="font-semibold text-ink">{t("reportQuestion")}</p>
      <div className="flex flex-wrap gap-2">
        {(["up", "down"] as const).map((r) => {
          const Icon = r === "up" ? ThumbsUp : ThumbsDown;
          const active = rating === r;
          return (
            <button
              key={r}
              type="button"
              data-testid={`report-feedback-${r}`}
              aria-pressed={active}
              onClick={() => setRating(r)}
              className={`${btn} ${active ? "border-brand bg-brand-wash text-ink" : "border-hairline bg-paper text-muted hover:text-ink"}`}
            >
              <Icon className="size-4" aria-hidden />
              {r === "up" ? t("yes") : t("no")}
            </button>
          );
        })}
      </div>
      {rating && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(rating, message);
          }}
        >
          <label htmlFor="report-feedback-msg" className="block text-sm text-ink">
            {rating === "down" ? t("whatWrong") : t("anythingElse")}
          </label>
          <textarea
            id="report-feedback-msg"
            data-testid="report-feedback-message"
            value={message}
            maxLength={2000}
            rows={3}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={rating === "down" ? t("whatWrongPlaceholder") : undefined}
            className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              data-testid="report-feedback-send"
              disabled={state === "sending"}
              className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
            >
              {state === "sending" ? t("sending") : t("send")}
            </button>
            {state === "error" && <p className="text-sm text-status-warn">{t("error")}</p>}
          </div>
        </form>
      )}
    </section>
  );
}
