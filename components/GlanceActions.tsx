"use client";

import { useEffect, useState } from "react";
import { Download, MessageCircle, Share2 } from "lucide-react";
import { ListenButton, type ListenButtonProps } from "@/components/ListenButton";

/**
 * GlanceActions — Dec 2026. The small action row at the bottom of the "At a
 * glance" box. Each action is its own component: add new ones to the row below
 * (each may render a full-width panel with `basis-full`).
 */
export interface ShareSummaryLabels {
  button: string;
  preparing: string;
  error: string;
  shareImage: string;
  whatsapp: string;
  download: string;
  previewAlt: string;
  privacyNote: string;
  linkNote: string;
  message: string;
}

export interface GlanceActionsProps {
  share: { reportId: string; locale: string; labels: ShareSummaryLabels };
  listen: ListenButtonProps;
}

export function GlanceActions({ share, listen }: GlanceActionsProps) {
  return (
    <div data-testid="glance-actions" data-print-hide className="flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
      <ListenButton {...listen} />
      <ShareSummaryButton {...share} />
    </div>
  );
}

const BUTTON =
  "inline-flex items-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink hover:bg-paper disabled:opacity-60";

interface Ready {
  file: File;
  preview: string;
  url: string | null;
  canShareFile: boolean;
}

/** Open the phone's share sheet with the image. A cancelled sheet is not an error. */
async function shareFile(file: File, text: string): Promise<void> {
  try {
    await navigator.share({ files: [file], text });
  } catch {
    // Cancelled, or the tap "expired" while the image loaded — the panel's button retries.
  }
}

function ShareSummaryButton({ reportId, locale, labels }: GlanceActionsProps["share"]) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [ready, setReady] = useState<Ready | null>(null);

  useEffect(() => {
    const preview = ready?.preview;
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [ready]);

  const prepare = async () => {
    setState("loading");
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, purpose: "card" }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { token, url } = (await res.json()) as { token: string; url?: string };
      const img = await fetch(`/api/share/card/${token}?lang=${encodeURIComponent(locale)}`);
      if (!img.ok) throw new Error(String(img.status));
      const file = new File([await img.blob()], "readmyreport-summary.png", { type: "image/png" });
      const canShareFile = typeof navigator.share === "function" && !!navigator.canShare?.({ files: [file] });
      setReady({ file, preview: URL.createObjectURL(file), url: url ?? null, canShareFile });
      setState("idle");
      if (canShareFile) await shareFile(file, labels.message);
    } catch {
      setState("error");
    }
  };

  if (!ready) {
    return (
      <>
        <button type="button" onClick={prepare} disabled={state === "loading"} data-testid="share-summary" className={BUTTON}>
          <Share2 className="size-4 text-brand" aria-hidden />
          {state === "loading" ? labels.preparing : labels.button}
        </button>
        {state === "error" && (
          <p role="alert" data-testid="share-summary-error" className="text-sm text-status-warn">
            {labels.error}
          </p>
        )}
      </>
    );
  }

  const message = ready.url ? `${labels.message}\n${ready.url}` : labels.message;
  return (
    <div data-testid="share-summary-panel" className="flex basis-full flex-col gap-3 sm:flex-row sm:items-start">
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: preview */}
      <img src={ready.preview} alt={labels.previewAlt} className="w-48 rounded-lg border border-hairline" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {ready.canShareFile && (
            <button type="button" onClick={() => shareFile(ready.file, labels.message)} className={BUTTON}>
              <Share2 className="size-4 text-brand" aria-hidden />
              {labels.shareImage}
            </button>
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="share-summary-whatsapp"
            className={BUTTON}
          >
            <MessageCircle className="size-4 text-brand" aria-hidden />
            {labels.whatsapp}
          </a>
          <a href={ready.preview} download={ready.file.name} data-testid="share-summary-download" className={BUTTON}>
            <Download className="size-4 text-brand" aria-hidden />
            {labels.download}
          </a>
        </div>
        <p className="text-sm text-muted">{labels.privacyNote}</p>
        {ready.url && <p className="text-sm text-muted">{labels.linkNote}</p>}
      </div>
    </div>
  );
}
