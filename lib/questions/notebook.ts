/**
 * lib/questions/notebook.ts — pure helpers for the question notebook
 * (Dec 2026, membership Phase 1). Kept separate from the server actions so they
 * can be unit-tested without Supabase.
 */
export const MAX_QUESTION_LENGTH = 500;

/** Trim and collapse whitespace; null when empty or too long. */
export function normaliseQuestion(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const q = raw.replace(/\s+/g, " ").trim();
  if (q.length === 0 || q.length > MAX_QUESTION_LENGTH) return null;
  return q;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}

export interface SavedQuestion {
  id: string;
  question: string;
  done: boolean;
  report_id: string | null;
  created_at: string;
  done_at: string | null;
}

/** Open questions first (newest first), then done ones (most recently ticked first). */
export function sortNotebook(rows: SavedQuestion[]): { open: SavedQuestion[]; done: SavedQuestion[] } {
  const open = rows.filter((r) => !r.done).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const done = rows
    .filter((r) => r.done)
    .sort((a, b) => (b.done_at ?? b.created_at).localeCompare(a.done_at ?? a.created_at));
  return { open, done };
}
