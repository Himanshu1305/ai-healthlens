"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { HomeDict } from "@/content/home/i18n/types";
import { emph, fill, guideHref } from "@/lib/i18n/home-format";

export interface SearchItem {
  /** Display name, e.g. "Vitamin D (25-OH)". */
  n: string;
  slug: string;
  /** Body-system group name, e.g. "Vitamins & minerals". */
  g: string;
}

/**
 * TestSearch — the homepage "Search 180+ tests" box. Instant, client-side match
 * over the real parameter guide list (passed in from the server, so every result
 * links to a page that exists). Word-start matches rank first. Enter (or "See all
 * results") goes to the site search page. The idle placeholder cycles a few
 * example test names (CSS only; static under reduced motion).
 */
export function TestSearch({
  t,
  items,
  guides,
}: {
  t: HomeDict["search"];
  items: SearchItem[];
  guides: Record<string, string>;
}) {
  const [q, setQ] = useState("");
  const listId = useId();
  const query = q.trim().toLowerCase();

  const hits = useMemo(() => {
    if (!query) return [];
    const rank = (n: string) => {
      const l = n.toLowerCase();
      if (l.startsWith(query)) return 0;
      if (l.split(/[^a-z0-9]+/).some((w) => w.startsWith(query))) return 1;
      return 2;
    };
    return items
      .filter((i) => i.n.toLowerCase().includes(query))
      .sort((a, b) => rank(a.n) - rank(b.n) || a.n.length - b.n.length);
  }, [items, query]);

  return (
    <form action="/search" method="get" role="search" className="relative" data-testid="home-test-search">
      <label className="flex min-h-[50px] items-center gap-2.5 rounded-xl border-[1.5px] border-brand bg-surface px-3.5 shadow-sm">
        <Search className="size-[18px] shrink-0 text-brand" aria-hidden />
        <span className="sr-only">{fill(t.label, { n: items.length })}</span>
        <span className="relative h-6 min-w-0 flex-1">
          <input
            name="q"
            type="search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-controls={listId}
            className="absolute inset-0 w-full border-0 bg-transparent p-0 text-base text-ink outline-none"
          />
          {!q && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-base text-muted">
              {fill(t.placeholder, { n: items.length })}
              <span className="block h-6 shrink-0 overflow-hidden">
                <span className="home-words flex flex-col">
                  {t.examples.map((w) => (
                    <span key={w} dir="ltr" className="h-6 font-semibold leading-6 text-brand">{w}</span>
                  ))}
                </span>
              </span>
            </span>
          )}
        </span>
        <span className="shrink-0 rounded-md bg-brand-wash px-2 py-0.5 text-xs font-bold text-brand">{fill(t.count, { n: items.length })}</span>
      </label>
      {query && (
        <div id={listId} className="absolute inset-x-0 top-[56px] z-30 rounded-xl border border-hairline bg-surface p-1.5 shadow-xl">
          <ul>
            {hits.slice(0, 6).map((h) => (
              <li key={h.slug}>
                <Link href={guideHref(guides, h.slug)} className="flex justify-between gap-3 rounded-lg px-2.5 py-2 text-[15px] text-ink hover:bg-paper">
                  <span>
                    {emph(t.whatIs, (w) => <strong>{w}</strong>, { name: h.n })}
                  </span>
                  <span className="shrink-0 text-xs text-muted">{h.g}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="px-2.5 pb-1 pt-2 text-[13px] text-muted">
            {hits.length > 0
              ? fill(hits.length > 1 ? t.matchMany : t.matchOne, { n: hits.length, q: q.trim() })
              : fill(t.noMatch, { q: q.trim() })}
            {" · "}
            <Link href={`/search?q=${encodeURIComponent(q.trim())}`} className="font-semibold text-brand hover:underline">
              {t.seeAll}
            </Link>
          </p>
        </div>
      )}
    </form>
  );
}
