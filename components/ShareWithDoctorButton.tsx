"use client";

import { useState } from "react";
import { Share2, Copy, Check } from "lucide-react";

/**
 * ShareWithDoctorButton — NIGHT5 Task 20. Generates a 72-hour read-only share link
 * for a report and offers one-click copy + a WhatsApp share. No medical strings —
 * only the button label, the copied confirmation, and an error line.
 */
export function ShareWithDoctorButton({ reportId }: { reportId: string }) {
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [url, setUrl] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setState("loading");
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { url: string; whatsappUrl: string };
      setUrl(data.url);
      setWhatsappUrl(data.whatsappUrl);
      setState("ready");
    } catch {
      setState("error");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — the link is still visible to copy manually */
    }
  };

  if (state === "ready") {
    return (
      <div data-testid="share-link-ready" className="space-y-3">
        <p className="text-sm text-muted">Anyone with this link can view a read-only summary for 72 hours.</p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            readOnly
            value={url}
            data-testid="share-link-url"
            className="min-w-0 flex-1 rounded-md border border-hairline bg-surface px-3 py-2 text-sm text-ink"
            aria-label="Shareable link"
          />
          <button type="button" onClick={copy} data-testid="share-link-copy" className="inline-flex items-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink hover:bg-surface">
            {copied ? <Check className="size-4 text-status-good" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? "Copied" : "Copy"}
          </button>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-testid="share-link-whatsapp" className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-foreground hover:opacity-95">
            Share on WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={generate}
        disabled={state === "loading"}
        data-testid="share-with-doctor-button"
        className="inline-flex items-center gap-2 rounded-md border border-hairline px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface disabled:opacity-60"
      >
        <Share2 className="size-4" aria-hidden />
        {state === "loading" ? "Creating link…" : "Share with doctor"}
      </button>
      {state === "error" && (
        <p data-testid="share-link-error" className="text-sm text-status-warn">
          We couldn&apos;t create a share link just now. Please try again.
        </p>
      )}
    </div>
  );
}
