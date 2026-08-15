"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  filterEntries,
  groupResults,
  MIN_QUERY_LEN,
  type SearchEntry,
} from "@/lib/search/filter";

/** Full-page results list for /search?q= (Enter-without-selection). */
export function SearchResultsList({ q }: { q: string }) {
  const t = useTranslations("search");
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/search-index.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((data: SearchEntry[]) => !cancelled && setEntries(data))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => {
    if (!entries) return [];
    return groupResults(filterEntries(entries, q, 40));
  }, [entries, q]);

  if (!q || q.trim().length < MIN_QUERY_LEN) {
    return (
      <p className="mt-6 text-muted" data-testid="search-prompt">
        {t("prompt")}{" "}
        <Link href="/parameters" className="text-brand hover:underline">
          {t("allParameters")}
        </Link>
      </p>
    );
  }

  if (failed) {
    return (
      <p className="mt-6 text-muted" data-testid="search-degraded">
        Search is unavailable.{" "}
        <Link href="/parameters" className="text-brand hover:underline">
          {t("allParameters")}
        </Link>
      </p>
    );
  }

  if (entries && groups.length === 0) {
    return (
      <p className="mt-6 text-muted" data-testid="search-empty">
        {t("noResults")}{" "}
        <Link href="/parameters" className="text-brand hover:underline">
          {t("allParameters")}
        </Link>
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-8">
      {groups.map((group) => (
        <section key={group.type}>
          <h2 className="font-serif text-lg font-semibold text-ink">
            {group.label}
          </h2>
          <ul className="mt-2 space-y-2">
            {group.items.map((item) => (
              <li key={item.slug}>
                <Link
                  href={item.slug}
                  className="font-medium text-brand hover:underline"
                >
                  {item.title}
                </Link>
                <p className="text-sm text-muted">{item.excerpt}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
