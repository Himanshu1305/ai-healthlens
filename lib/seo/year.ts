/**
 * The year shown in "best of" and guide titles (Dec 2026).
 *
 * From 1 December the label moves to the NEXT year, the way most "best X (year)"
 * pages roll over. Pages are statically built (no ISR, see open-next.config.ts),
 * so the label is fixed at build time and flips on the first deploy on or after
 * 1 December. Nobody has to edit a title by hand each year.
 *
 * Use it ONLY on comparison and how-to guide titles — never on a test or
 * condition page, where a year would be fake freshness on medical facts.
 */
export function seoYear(now: Date = new Date()): number {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() === 11 ? y + 1 : y;
}

/** "How to Read a Blood Test Report" → "How to Read a Blood Test Report (2027 Guide)". */
export function withGuideYear(title: string, now: Date = new Date()): string {
  return `${title} (${seoYear(now)} Guide)`;
}
