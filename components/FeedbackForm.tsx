"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

/** The /feedback page form. Optional email so guests can get a reply. */
export function FeedbackForm({ from }: { from?: string | null }) {
  const t = useTranslations("feedback");
  const locale = useLocale();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "empty" | "tooMany">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return setState("empty");
    setState("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "general",
          message: message.trim(),
          email: email.trim() || undefined,
          page: from && from.startsWith("/") ? from : "/feedback",
          locale,
        }),
      });
      setState(res.ok ? "done" : res.status === 429 ? "tooMany" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p data-testid="feedback-page-thanks" className="rounded-xl border border-hairline bg-brand-wash p-4 text-ink">
        {t("pageThanks")}
      </p>
    );
  }

  const field = "w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-ink";
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" data-testid="feedback-form">
      <div className="space-y-1.5">
        <label htmlFor="fb-message" className="block text-sm font-medium text-ink">{t("messageLabel")}</label>
        <textarea id="fb-message" data-testid="feedback-message" rows={6} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} className={field} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="fb-email" className="block text-sm font-medium text-ink">{t("emailLabel")}</label>
        <input id="fb-email" type="email" dir="ltr" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" data-testid="feedback-send" disabled={state === "sending"} className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-60">
          {state === "sending" ? t("sending") : t("send")}
        </button>
        {state === "error" && <p className="text-sm text-status-warn">{t("error")}</p>}
        {state === "empty" && <p className="text-sm text-status-warn">{t("empty")}</p>}
        {state === "tooMany" && <p className="text-sm text-status-warn">{t("tooMany")}</p>}
      </div>
    </form>
  );
}
