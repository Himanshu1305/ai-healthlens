"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { AGENT_MESSAGE_CAP } from "@/lib/ai/agent";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";

export interface AgentReportOption {
  id: string;
  /** Lab · date — never a patient name. */
  label: string;
  /** Family member's label when the report is theirs; null for the account holder. */
  personLabel: string | null;
}
interface Msg {
  role: "user" | "agent";
  content: string;
}

function optionLabel(r: AgentReportOption): string {
  return r.personLabel ? `${r.personLabel} — ${r.label}` : r.label;
}
function opening(r: AgentReportOption | undefined): string {
  if (!r) return "";
  return `I can see your ${r.label} report. What would you like to know about your results? I can help with diet, exercise and lifestyle, and explain what your values mean.`;
}

/**
 * AgentChat — the Pro health agent conversation UI (results-page tab). A report
 * selector, a warm opening that references the selected report, a scrolling
 * conversation, a persistent disclaimer, and a remaining-message counter. The
 * response is buffered (guardrail-scanned server-side) — a "thinking" indicator
 * shows while it is fetched. Mobile-first: the input never overflows at 390px.
 */
export function AgentChat({
  reports,
  initialReportId,
  initialRemaining = AGENT_MESSAGE_CAP,
}: {
  reports: AgentReportOption[];
  initialReportId: string;
  /** Server-computed questions remaining today (per user per day). Survives reload. */
  initialRemaining?: number;
}) {
  const [reportId, setReportId] = useState(
    reports.some((r) => r.id === initialReportId) ? initialReportId : reports[0]?.id ?? "",
  );
  const selected = reports.find((r) => r.id === reportId);
  // NIGHT4 — the reader's remembered language preference (localStorage rmr_lang_pref).
  // Passed to /api/agent so Meera answers in Hindi when it is set to "hi".
  const { lang: langPref } = useLanguagePreference();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  // The daily limit is per user per day, NOT per report — switching reports must
  // never reset it, and it is seeded from the server so a reload shows the true
  // count (not an optimistic full cap).
  const [remaining, setRemaining] = useState(Math.max(0, initialRemaining));
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset only the CONVERSATION when the selected report changes — the daily
  // counter carries across reports.
  useEffect(() => {
    setMessages(selected ? [{ role: "agent", content: opening(selected) }] : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy || remaining <= 0 || !reportId) return;
    const history = messages.map((m) => ({ role: m.role === "agent" ? "assistant" : "user", content: m.content }));
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reportId, message: text, history, langPref: langPref === "en" ? undefined : langPref }),
      });
      const data = await res.json().catch(() => ({}));
      const reply =
        typeof data.message === "string" && data.message
          ? data.message
          : "I'm having trouble right now — please try again in a moment.";
      setMessages((m) => [...m, { role: "agent", content: reply }]);
      if (typeof data.remaining === "number") setRemaining(data.remaining);
    } catch {
      setMessages((m) => [...m, { role: "agent", content: "I'm having trouble right now — please try again in a moment." }]);
    } finally {
      setBusy(false);
    }
  }

  if (reports.length === 0) {
    return (
      <div className="rounded-xl border border-hairline bg-surface p-6 text-center" data-testid="agent-empty">
        <Sparkles className="mx-auto mb-3 size-6 text-brand" aria-hidden />
        <h3 className="mb-1 font-serif text-lg font-semibold text-ink">No reports to discuss yet</h3>
        <p className="text-sm text-muted">
          Upload a lab report and I can help you understand your results and prepare questions for your doctor.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col" data-testid="agent-chat">
      {/* Report selector (D2) */}
      <label className="mb-3 block">
        <span className="mb-1 block text-sm font-medium text-ink">Talk about</span>
        <select
          data-testid="agent-report-select"
          value={reportId}
          onChange={(e) => setReportId(e.target.value)}
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-base text-ink"
        >
          {reports.map((r) => (
            <option key={r.id} value={r.id}>
              {optionLabel(r)}
            </option>
          ))}
        </select>
      </label>

      {/* Conversation */}
      <div
        ref={scrollRef}
        data-testid="agent-messages"
        className="mb-2 min-h-64 max-h-[28rem] space-y-3 overflow-y-auto rounded-xl border border-hairline bg-paper p-4"
      >
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <p
              data-testid={m.role === "user" ? "agent-user-msg" : "agent-reply"}
              className={
                "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm " +
                (m.role === "user" ? "bg-brand text-brand-foreground" : "bg-surface text-ink")
              }
            >
              {m.content}
            </p>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start" data-testid="agent-thinking">
            <p className="rounded-2xl bg-surface px-4 py-2.5 text-sm text-muted">Thinking…</p>
          </div>
        )}
      </div>

      {/* Disclaimer (persistent, not dismissible) + counter */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted" data-testid="agent-disclaimer">
          I can help with diet and lifestyle questions. For medical advice, please consult your doctor.
        </p>
        <p className="text-xs text-muted tabular-nums" data-testid="agent-counter">
          {remaining} question{remaining === 1 ? "" : "s"} remaining today
        </p>
      </div>

      {/* Input */}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <textarea
          data-testid="agent-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          placeholder={remaining > 0 ? "Ask about your results…" : "Daily limit reached — resets tomorrow"}
          disabled={busy || remaining <= 0}
          className="min-h-11 flex-1 resize-none rounded-md border border-hairline bg-surface px-3 py-2.5 text-base text-ink placeholder:text-muted disabled:opacity-60"
        />
        <button
          type="submit"
          data-testid="agent-send"
          aria-label="Send message"
          disabled={busy || remaining <= 0 || !input.trim()}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-brand text-brand-foreground hover:opacity-95 disabled:opacity-50"
        >
          <Send className="size-5" aria-hidden />
        </button>
      </form>
    </div>
  );
}
