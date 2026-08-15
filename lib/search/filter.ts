/**
 * lib/search/filter.ts — pure, dependency-free ranking for the client-side site
 * search. Shared by the SiteSearch island, the /search results page, and tests.
 *
 * Ranking priority: exact/prefix title > synonym > keyword > excerpt. The query
 * is treated as a literal substring (lower-cased, trimmed) — never compiled into
 * a RegExp — so special characters in ?q= can never inject or crash.
 */
export type SearchType = "parameter" | "panel" | "article" | "page";

export interface SearchEntry {
  title: string;
  slug: string; // absolute path, e.g. /parameters/hemoglobin
  type: SearchType;
  keywords: string[];
  synonyms: string[];
  excerpt: string;
}

export interface RankedEntry extends SearchEntry {
  score: number;
}

export const MIN_QUERY_LEN = 2;

function norm(s: string): string {
  return s.toLowerCase().trim();
}

/** Score one entry against an already-normalised query, or 0 for no match. */
function scoreEntry(e: SearchEntry, q: string): number {
  const title = norm(e.title);
  if (title === q) return 100;
  if (title.startsWith(q)) return 90;

  // An exact synonym hit ("hb"→Hemoglobin, "sgpt"→ALT) is a stronger signal
  // than a mere substring in another title ("hb" inside "hba1c").
  if (e.synonyms.some((s) => norm(s) === q)) return 85;

  if (title.includes(q)) return 80;

  const syn = e.synonyms.some((s) => {
    const n = norm(s);
    return n.startsWith(q) || n.includes(q);
  });
  if (syn) return 60;

  const kw = e.keywords.some((k) => norm(k).includes(q));
  if (kw) return 40;

  if (norm(e.excerpt).includes(q)) return 20;
  return 0;
}

/**
 * Rank entries for a query. Returns [] for queries shorter than MIN_QUERY_LEN.
 * Results are sorted by score desc, then title asc, and capped at `limit`.
 */
export function filterEntries(
  entries: SearchEntry[],
  query: string,
  limit = 8,
): RankedEntry[] {
  const q = norm(query ?? "");
  if (q.length < MIN_QUERY_LEN) return [];
  const scored: RankedEntry[] = [];
  for (const e of entries) {
    const score = scoreEntry(e, q);
    if (score > 0) scored.push({ ...e, score });
  }
  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return scored.slice(0, limit);
}

export const TYPE_GROUPS: { type: SearchType; label: string }[] = [
  { type: "parameter", label: "Parameters" },
  { type: "panel", label: "Panels" },
  { type: "article", label: "Articles" },
  { type: "page", label: "Pages" },
];

/** Group ranked results by type in display order, dropping empty groups. */
export function groupResults(
  ranked: RankedEntry[],
): { type: SearchType; label: string; items: RankedEntry[] }[] {
  return TYPE_GROUPS.map((g) => ({
    ...g,
    items: ranked.filter((r) => r.type === g.type),
  })).filter((g) => g.items.length > 0);
}
