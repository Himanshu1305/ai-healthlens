"use client";

/**
 * components/ReviewStep.tsx — MULTIPAGE Part B, Phase 9: the extraction-review
 * step. The most valuable half of the multi-page feature — the human check
 * against a vision hallucination.
 *
 * It shows every value we read from the user's photos, with its unit, printed
 * range and the PAGE it came from, and lets the user correct any before we
 * explain them. The corrected value is what gets analysed (9.3). Flags are NEVER
 * shown as editable and are always recomputed in code on the server (9.4). The
 * step is shown by default but is skippable — "these look right" confirms as-is
 * (9.6).
 */
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, Pencil, TriangleAlert } from "lucide-react";

export interface ReviewCandidate {
  index: number;
  name: string;
  value: string;
  unit: string | null;
  rangeLow: number | null;
  rangeHigh: number | null;
  page: number;
  /**
   * The vision model's 0–1 confidence for this reading, when the pipeline recorded
   * one. Below LOW_CONFIDENCE we surface a subtle warning so the user double-checks
   * (OVERNIGHT2 Task 10). Absent for reports extracted before confidence was stored.
   */
  confidence?: number | null;
}

/** Below this the reading is flagged for a closer look. */
const LOW_CONFIDENCE = 0.5;

const NUMERIC_RE = /^[<>]?\s*-?\d+(\.\d+)?$/;

export function ReviewStep({
  reportId,
  candidates,
}: {
  reportId: string;
  candidates: ReviewCandidate[];
}) {
  const t = useTranslations("review");
  const router = useRouter();
  const [values, setValues] = useState<Record<number, string>>(() =>
    Object.fromEntries(candidates.map((c) => [c.index, c.value])),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);

  const original = useMemo(
    () => Object.fromEntries(candidates.map((c) => [c.index, c.value])),
    [candidates],
  );

  // Group by page so the user sees which photo each value came from.
  const byPage = useMemo(() => {
    const groups = new Map<number, ReviewCandidate[]>();
    for (const c of candidates) {
      const arr = groups.get(c.page) ?? [];
      arr.push(c);
      groups.set(c.page, arr);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  }, [candidates]);

  async function onConfirm() {
    if (submitting) return;
    // Every edited value must be numeric before we proceed (9 edge).
    const corrections = candidates
      .filter((c) => values[c.index] !== original[c.index])
      .map((c) => ({ index: c.index, value: values[c.index] }));
    if (corrections.some((c) => !NUMERIC_RE.test((c.value ?? "").trim()))) {
      setError(true);
      return;
    }
    setError(false);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/reports/${reportId}/confirm-review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ corrections }),
      });
      if (!res.ok && res.status !== 202) {
        setSubmitting(false);
        setError(true);
        return;
      }
      router.push(`/results/${reportId}?processing=true`);
    } catch {
      setSubmitting(false);
      setError(true);
    }
  }

  return (
    <div
      className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6"
      data-testid="review-step"
    >
      <div className="space-y-2">
        <h1 className="font-serif text-2xl font-semibold text-ink">{t("title")}</h1>
        <p className="text-muted">{t("intro")}</p>
        <p className="text-sm font-medium text-ink" data-testid="review-count">
          {t("valuesHeading", { count: candidates.length })}
        </p>
      </div>

      {candidates.length === 0 && (
        <div
          data-testid="review-empty"
          className="rounded-lg border border-hairline bg-surface p-4 text-sm text-muted"
        >
          {t("emptyBody")}
        </div>
      )}

      <div className="space-y-6">
        {byPage.map(([page, rows]) => (
          <section key={page} data-testid="review-page" data-page={page} className="space-y-2">
            <h2 className="text-sm font-semibold text-muted">
              {t("pageLabel", { n: page })}
            </h2>
            <ul className="space-y-3">
              {rows.map((c) => {
                const changed = values[c.index] !== original[c.index];
                return (
                  <li
                    key={c.index}
                    data-testid="review-row"
                    data-name={c.name}
                    className="space-y-1 rounded-lg border border-hairline bg-surface p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-ink">{c.name}</span>
                      <div className="flex items-center gap-2">
                        <label className="sr-only" htmlFor={`val-${c.index}`}>
                          {t("editAria", { name: c.name })}
                        </label>
                        <Pencil className="size-3.5 text-muted" aria-hidden />
                        <input
                          id={`val-${c.index}`}
                          data-testid="review-value"
                          inputMode="decimal"
                          value={values[c.index] ?? ""}
                          onChange={(e) =>
                            setValues((v) => ({ ...v, [c.index]: e.target.value }))
                          }
                          className="w-24 rounded-md border border-hairline bg-paper px-2 py-1 text-right text-ink"
                        />
                        {c.unit ? <span className="text-sm text-muted">{c.unit}</span> : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span>
                        {c.rangeLow != null && c.rangeHigh != null
                          ? t("rangeLabel", { low: c.rangeLow, high: c.rangeHigh, unit: c.unit ?? "" })
                          : t("noRange")}
                      </span>
                      <span data-testid="review-from-page">{t("fromPage", { n: c.page })}</span>
                    </div>
                    {c.confidence != null && c.confidence < LOW_CONFIDENCE && (
                      <p
                        className="flex items-center gap-1.5 text-xs text-status-warn"
                        data-testid="review-low-confidence"
                      >
                        <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
                        {t("lowConfidence")}
                      </p>
                    )}
                    {changed && (
                      <p className="text-xs text-brand" data-testid="review-corrected">
                        {t("correctedNote")}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {error && (
        <p className="text-sm text-status-warn" data-testid="review-error">
          {t("nonNumeric")}
        </p>
      )}

      <div className="space-y-2">
        <button
          type="button"
          data-testid="review-confirm"
          onClick={onConfirm}
          disabled={submitting}
          aria-disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-5 py-3 text-base font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="size-5" aria-hidden />
          {submitting ? t("confirming") : t("confirm")}
        </button>
        <p className="text-center text-xs text-muted" data-testid="review-skip-hint">
          {t("skipHint")}
        </p>
      </div>
    </div>
  );
}
