"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { LiveLanguage } from "@/content/i18n/hub";

/**
 * HubLanguageSearch — the searchable Live-language list on the per-parameter hub
 * (LANG_INDEX Task 2). Client-side only (no API): the box filters Live cards by
 * native name + English label, case-insensitive. Zero matches shows a "not
 * available yet" note. The Coming Soon section lives OUTSIDE this component on the
 * hub page, so it is never hidden by search.
 */
export function HubLanguageSearch({ live }: { live: LiveLanguage[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return live;
    return live.filter(
      (l) => l.native.toLowerCase().includes(q) || l.english.toLowerCase().includes(q),
    );
  }, [query, live]);

  return (
    <div>
      <div className="mb-4">
        <label className="sr-only" htmlFor="hub-language-search">Search languages</label>
        <input
          id="hub-language-search"
          type="text"
          inputMode="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search languages..."
          data-testid="hub-search"
          className="w-full rounded-xl border border-hairline bg-surface px-4 py-3 text-base text-ink outline-none placeholder:text-muted focus:border-brand"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted" data-testid="hub-no-match">
          Language not available yet — more languages are coming.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((l) => (
            <li key={l.code}>
              <Link
                href={l.href}
                data-testid="live-lang-card"
                data-lang={l.code}
                className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4 hover:border-brand/40"
              >
                <span className="min-w-0">
                  <span className="block break-words text-lg font-medium text-ink" data-testid="live-lang-native">
                    {l.native}
                  </span>
                  <span className="block text-sm text-muted">{l.english}</span>
                </span>
                <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">
                  Live
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
