"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { SUGGESTED_PROMPTS, type AssistantIntent } from "@/lib/ai/assistant";

/**
 * The bounded assistant UI: three suggested prompts (no free-text-first design),
 * an optional parameter target, and a free-text box that is routed through the
 * server's intent classification + refusal path. Available only when the user
 * has ai_chat consent — otherwise a link to enable it in Settings.
 */
export function AssistantSection({
  reportId,
  parameters,
  available,
}: {
  reportId: string;
  parameters: string[];
  available: boolean;
}) {
  const t = useTranslations("assistant");
  const [target, setTarget] = useState(parameters[0] ?? "");
  const [freeText, setFreeText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function ask(intent: AssistantIntent | undefined, question: string) {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          question,
          intent,
          targetParameter: intent === "doctor_questions" ? undefined : target,
        }),
      });
      const data = await res.json();
      setMessage(data.message ?? t("error"));
    } catch {
      setMessage(t("error"));
    } finally {
      setLoading(false);
    }
  }

  if (!available) {
    return (
      <section className="mt-10 rounded-xl border border-hairline bg-surface p-5" data-testid="assistant-unavailable">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("title")}</h2>
        <p className="mt-2 text-sm text-muted">
          {t("consentNeeded")}{" "}
          <Link href="/settings" className="text-brand hover:underline">
            {t("enableInSettings")}
          </Link>
        </p>
      </section>
    );
  }

  const promptLabel = (intent: AssistantIntent) =>
    ({
      explain_simpler: t("promptExplain"),
      trend_question: t("promptTrend"),
      doctor_questions: t("promptDoctor"),
    })[intent];

  return (
    <section className="mt-10 rounded-xl border border-hairline bg-surface p-5" data-testid="assistant-panel">
      <h2 className="font-serif text-xl font-semibold text-ink">{t("title")}</h2>
      <p className="mt-1 text-sm text-muted">{t("intro")}</p>

      {parameters.length > 0 && (
        <label className="mt-4 block text-sm">
          <span className="text-muted">{t("targetLabel")}</span>
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            data-testid="assistant-target"
            className="mt-1 w-full rounded-md border border-hairline bg-paper px-3 py-2 text-ink"
          >
            {parameters.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((sp) => (
          <button
            key={sp.intent}
            type="button"
            disabled={loading}
            data-testid={`assistant-prompt-${sp.intent}`}
            onClick={() => ask(sp.intent, promptLabel(sp.intent))}
            className="rounded-full border border-hairline px-3 py-1.5 text-sm text-ink hover:border-brand/50 disabled:opacity-50"
          >
            {sp.label}
          </button>
        ))}
      </div>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (freeText.trim().length >= 2) ask(undefined, freeText.trim());
        }}
      >
        <input
          type="text"
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
          placeholder={t("freeTextPlaceholder")}
          data-testid="assistant-freetext"
          className="w-full rounded-md border border-hairline bg-paper px-3 py-2 text-sm text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground disabled:opacity-50"
        >
          {t("send")}
        </button>
      </form>

      {loading && <p className="mt-4 text-sm text-muted">{t("thinking")}</p>}
      {message && (
        <div
          data-testid="assistant-response"
          className="mt-4 whitespace-pre-line rounded-lg border border-hairline bg-paper p-4 text-sm text-ink"
        >
          {message}
        </div>
      )}
    </section>
  );
}
