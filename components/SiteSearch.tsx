"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  filterEntries,
  groupResults,
  MIN_QUERY_LEN,
  type SearchEntry,
} from "@/lib/search/filter";

const POPULAR: { title: string; slug: string }[] = [
  { title: "Hemoglobin", slug: "/parameters/hemoglobin" },
  { title: "HbA1c", slug: "/parameters/hba1c" },
  { title: "TSH", slug: "/parameters/tsh" },
  { title: "LDL Cholesterol", slug: "/parameters/ldl-cholesterol" },
  { title: "Vitamin D (25-OH)", slug: "/parameters/vitamin-d-25-oh" },
];

/**
 * Client-side site search. Fetches the static index once on first focus, filters
 * as the user types (min 2 chars), shows grouped results, and is fully keyboard
 * navigable (↑ ↓, Enter, Esc). Degrades to a link to /parameters if the index
 * cannot be loaded. On mobile it opens a full-screen overlay.
 */
export function SiteSearch() {
  const t = useTranslations("search");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Lazy-load the index on first open.
  useEffect(() => {
    if (!open || entries || failed) return;
    let cancelled = false;
    fetch("/search-index.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((data: SearchEntry[]) => {
        if (!cancelled) setEntries(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, entries, failed]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const ranked = useMemo(
    () => (entries ? filterEntries(entries, q, 8) : []),
    [entries, q],
  );
  const groups = useMemo(() => groupResults(ranked), [ranked]);
  const flat = ranked; // active index maps onto the flat ranked list

  useEffect(() => setActive(0), [q]);

  function go(slug: string) {
    setOpen(false);
    setQ("");
    router.push(slug);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flat.length) setActive((a) => (a + 1) % flat.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setActive((a) => (a - 1 + flat.length) % flat.length);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (flat.length) go(flat[active].slug);
      else if (q.trim().length >= MIN_QUERY_LEN)
        go(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  }

  const showPanel = open;
  const hasQuery = q.trim().length >= MIN_QUERY_LEN;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={t("open")}
        data-testid="search-trigger"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-9 items-center justify-center rounded-md border border-hairline text-muted hover:text-ink"
      >
        <Search className="size-4" aria-hidden />
      </button>

      {showPanel && (
        <div
          role="combobox"
          aria-expanded="true"
          aria-haspopup="listbox"
          aria-controls="site-search-listbox"
          className="fixed inset-x-0 top-0 z-50 border-b border-hairline bg-surface p-4 shadow-sm sm:absolute sm:inset-auto sm:right-0 sm:top-11 sm:w-96 sm:rounded-xl sm:border"
        >
          <div className="mb-3 flex items-center gap-2">
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <input
              ref={inputRef}
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={t("placeholder")}
              aria-label={t("label")}
              aria-controls="site-search-listbox"
              aria-autocomplete="list"
              data-testid="search-input"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="shrink-0 text-muted hover:text-ink sm:hidden"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div
            id="site-search-listbox"
            role="listbox"
            className="max-h-[70vh] overflow-y-auto"
          >
            {failed && (
              <p className="text-sm text-muted" data-testid="search-degraded">
                Search is unavailable.{" "}
                <Link href="/parameters" className="text-brand hover:underline">
                  {t("allParameters")}
                </Link>
              </p>
            )}

            {!failed && !hasQuery && (
              <div data-testid="search-popular">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                  {t("popular")}
                </p>
                <ul className="space-y-1">
                  {POPULAR.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={p.slug}
                        onClick={() => setOpen(false)}
                        className="block rounded-md px-2 py-1.5 text-sm text-ink hover:bg-paper"
                      >
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!failed && hasQuery && flat.length === 0 && (
              <p className="text-sm text-muted" data-testid="search-empty">
                {t("noResults")}
              </p>
            )}

            {!failed &&
              hasQuery &&
              groups.map((group) => (
                <div key={group.type} className="mb-3">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
                    {group.label}
                  </p>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const idx = flat.indexOf(item);
                      return (
                        <li key={item.slug} role="option" aria-selected={idx === active}>
                          <button
                            type="button"
                            onMouseEnter={() => setActive(idx)}
                            onClick={() => go(item.slug)}
                            className={`block w-full rounded-md px-2 py-1.5 text-left text-sm ${
                              idx === active ? "bg-paper text-ink" : "text-ink hover:bg-paper"
                            }`}
                          >
                            {item.title}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
