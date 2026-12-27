"use client";

import { useMemo } from "react";
import { CalendarPlus } from "lucide-react";
import { googleCalendarUrl, retestIcs } from "@/lib/results/glance";

/**
 * RetestReminder — Dec 2026. Adds a "recheck" date to the reader's own calendar
 * (.ics download or Google Calendar link). No account, no email, no server: the
 * event carries only test names and a "typical interval — follow your doctor"
 * note, never a value or a name.
 */
export function RetestReminder({
  weeks,
  tests,
  labels,
}: {
  weeks: number;
  tests: string[];
  labels: { text: string; ics: string; google: string; dateLabel: string };
}) {
  const date = useMemo(() => {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + weeks * 7);
    return d;
  }, [weeks]);
  const icsHref = useMemo(
    () => `data:text/calendar;charset=utf-8,${encodeURIComponent(retestIcs(date, tests))}`,
    [date, tests],
  );
  const pretty = date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div data-testid="retest-reminder" className="flex flex-col gap-2 text-sm">
      <p className="text-ink">
        {labels.text}{" "}
        <span className="whitespace-nowrap font-semibold">
          {labels.dateLabel} {pretty}
        </span>
      </p>
      <div className="flex flex-wrap gap-2" data-print-hide>
        <a
          href={icsHref}
          download="blood-test-recheck.ics"
          data-testid="retest-ics"
          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 font-medium text-ink hover:border-brand/50"
        >
          <CalendarPlus className="size-4" aria-hidden />
          {labels.ics}
        </a>
        <a
          href={googleCalendarUrl(date, tests)}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="retest-google"
          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 font-medium text-ink hover:border-brand/50"
        >
          {labels.google}
        </a>
      </div>
    </div>
  );
}
