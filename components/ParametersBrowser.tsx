"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

export interface BrowserParam {
  canonical: string;
  slug: string;
  aka: string[];
}
export interface BrowserGroup {
  key: string;
  name: string;
  slug: string; // panel pillar slug
  params: BrowserParam[];
}

/** Client-side filterable, panel-grouped parameter index. */
export function ParametersBrowser({ groups }: { groups: BrowserGroup[] }) {
  const t = useTranslations("parameters");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return groups;
    return groups
      .map((g) => ({
        ...g,
        params: g.params.filter(
          (p) =>
            p.canonical.toLowerCase().includes(query) ||
            p.aka.some((a) => a.toLowerCase().includes(query)),
        ),
      }))
      .filter((g) => g.params.length > 0);
  }, [groups, q]);

  return (
    <div className="pt-6">
      <input
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("indexFilterPlaceholder")}
        aria-label={t("indexFilterLabel")}
        data-testid="parameters-filter"
        className="mb-8 w-full rounded-lg border border-hairline bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:border-brand/50"
      />

      {filtered.length === 0 ? (
        <p className="text-muted" data-testid="parameters-nomatch">
          {t("indexNoMatch")}
        </p>
      ) : (
        <div className="space-y-8">
          {filtered.map((g) => (
            <section key={g.key}>
              <h2 className="mb-3 font-serif text-xl font-semibold text-ink">
                <Link href={`/parameters/panels/${g.slug}`} className="hover:text-brand">
                  {g.name}
                </Link>
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {g.params.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/parameters/${p.slug}`}
                      className="flex flex-col rounded-lg border border-hairline bg-surface px-3 py-2 hover:border-brand/50"
                    >
                      <span className="text-sm font-medium text-ink">{p.canonical}</span>
                      {p.aka.length > 0 && (
                        <span className="text-xs text-muted">{p.aka.slice(0, 4).join(", ")}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
