"use client";

import { useEffect, useState } from "react";
import { tier3Message } from "@/lib/parameters/fallback-tier";

/**
 * FallbackOneLiner — NIGHT23 Task 6. For a parameter with NO content page, render
 * the Tier-3 message immediately, then fetch the cache-or-Gemini one-liner async
 * and swap to Tier 2 if one comes back. The card's value + range are server-
 * rendered separately, so this never blocks them.
 */
export function FallbackOneLiner({
  canonical,
  initialDescription,
}: {
  canonical: string;
  /** Server cache hit, if any — renders Tier 2 straight away (no fetch needed). */
  initialDescription?: string | null;
}) {
  const [description, setDescription] = useState<string | null>(initialDescription ?? null);

  useEffect(() => {
    if (description) return; // already Tier 2 from the server cache
    let cancelled = false;
    fetch(`/api/parameters/fallback?name=${encodeURIComponent(canonical)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.description === "string") setDescription(d.description);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canonical, description]);

  const tier = description ? 2 : 3;
  return (
    <p
      data-testid="param-oneliner"
      data-tier={tier}
      className={tier === 3 ? "text-sm text-muted" : "text-sm text-ink/80"}
    >
      {description ?? tier3Message(canonical)}
    </p>
  );
}
