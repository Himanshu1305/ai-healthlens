"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { waitForLocalization } from "@/lib/results/localize-client";

/**
 * LocalizeBanner — shown on a results page that is still in English for a reader
 * who chose another language. Asks the server to write it, then refreshes. It
 * never stays "writing" for more than 90 seconds. Text comes from the server
 * page, already in the reader's language.
 */
export function LocalizeBanner({
  reportId,
  lang,
  writingText,
  failedText,
}: {
  reportId: string;
  lang: string;
  writingText: string;
  failedText: string;
}) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const signal = { aborted: false };
    void waitForLocalization(reportId, lang, { signal }).then((outcome) => {
      if (signal.aborted) return;
      if (outcome === "ready") router.refresh();
      else setFailed(true);
    });
    return () => {
      signal.aborted = true;
    };
  }, [reportId, lang, router]);

  return (
    <div
      role="status"
      data-testid="localize-banner"
      data-state={failed ? "failed" : "writing"}
      data-print-hide
      className="space-y-2 rounded-lg border border-hairline bg-brand-wash px-4 py-3 text-sm text-ink"
    >
      <p>{failed ? failedText : writingText}</p>
      {!failed && (
        <div className="h-1.5 overflow-hidden rounded-full bg-brand/10" aria-hidden>
          <div className="h-full w-1/2 animate-pulse rounded-full bg-brand" />
        </div>
      )}
    </div>
  );
}
