import type { Result } from "./api";
import { fill, type Words } from "./i18n";

export function flagWord(r: Result, t: Words): string {
  if (r.reason === "word") return r.expected && r.flag !== "normal" ? fill(t.f_wordDiff, { w: r.expected }) : t.f_word;
  if (r.reason === "no_range") return t.f_none;
  if (r.reason === "calculated") return t.f_calc;
  if (r.reason === "unreadable") return t.f_unread;
  const map: Record<string, string> = { normal: t.f_normal, low: t.f_low, high: t.f_high, borderline_low: t.f_bl, borderline_high: t.f_bh, critical_low: t.f_cl, critical_high: t.f_ch };
  return map[r.flag] ?? t.f_none;
}

/** "12 to 15", "below 200", "above 60" in the lab's own numbers. */
export function rangeText(low: number | null, high: number | null): string | null {
  if (low !== null && high !== null) return `${low} – ${high}`;
  if (high !== null) return `< ${high}`;
  if (low !== null) return `> ${low}`;
  return null;
}
