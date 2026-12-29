"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X, Check } from "lucide-react";
import type { HomeDict } from "@/content/home/i18n/types";
import { guideHref } from "@/lib/i18n/home-format";

type Flag = "Low" | "High" | "Borderline" | "Normal";

/** An illustrative sample report (not anyone's data), shown so visitors can see the product without uploading. */
const ROWS: { v: string; u: string; r: string; f: Flag; w: number; slug: string }[] = [
  { v: "11.2", u: "g/dL", r: "12–15", f: "Low", w: 36, slug: "hemoglobin" },
  { v: "12", u: "ng/mL", r: "15–150", f: "Low", w: 20, slug: "ferritin" },
  { v: "18", u: "ng/mL", r: "30–100", f: "Low", w: 30, slug: "vitamin-d-25-oh" },
  { v: "132", u: "mg/dL", r: "< 100", f: "High", w: 74, slug: "ldl-cholesterol" },
  { v: "180", u: "mg/dL", r: "< 150", f: "High", w: 70, slug: "triglycerides" },
  { v: "6.1", u: "%", r: "< 5.7", f: "Borderline", w: 62, slug: "hba1c" },
  { v: "2.1", u: "mIU/L", r: "0.4–4.0", f: "Normal", w: 48, slug: "tsh" },
  { v: "0.9", u: "mg/dL", r: "0.6–1.1", f: "Normal", w: 50, slug: "creatinine" },
];

export const FLAG_TEXT: Record<Flag, string> = {
  Low: "text-status-warn bg-status-warn/10",
  High: "text-status-warn bg-status-warn/10",
  Borderline: "text-status-warn bg-status-warn/5",
  Normal: "text-status-good bg-status-good/10",
};
const FLAG_BAR: Record<Flag, string> = {
  Low: "bg-status-warn",
  High: "bg-status-warn",
  Borderline: "bg-status-warn/60",
  Normal: "bg-status-good",
};

/**
 * SampleReport — the "Try a sample report" dialog. A modal with focus moved to
 * the close button on open, Escape + backdrop click to close, and focus returned
 * to the opener on close. Every row links to its real parameter guide.
 */
export function SampleReport({
  open,
  onClose,
  cta,
  t,
  flags,
  guides,
}: {
  open: boolean;
  onClose: () => void;
  cta: string;
  t: HomeDict["sample"];
  flags: HomeDict["flags"];
  guides: Record<string, string>;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-ink/55 p-4"
      onClick={onClose}
      data-testid="sample-report"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sample-report-title"
        onClick={(e) => e.stopPropagation()}
        className="home-in max-h-[calc(100vh-2rem)] w-full max-w-[980px] overflow-auto rounded-2xl bg-paper shadow-2xl"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-hairline bg-surface px-4 py-3">
          <div>
            <h2 id="sample-report-title" className="text-lg font-bold text-ink">
              {t.title}
            </h2>
            <p className="text-[13px] text-muted">{t.subtitle}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-hairline bg-surface text-ink hover:border-brand"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="grid gap-3.5 p-4 md:grid-cols-[1.4fr_1fr]">
          <ul className="flex flex-col gap-2">
            {ROWS.map((r) => (
              <li key={r.slug}>
                <Link href={guideHref(guides, r.slug)} className="block rounded-xl border border-hairline bg-surface px-3 py-2.5 hover:border-brand">
                  <span className="flex flex-wrap justify-between gap-2 text-sm">
                    <strong className="text-ink">{t.rows[r.slug]}</strong>
                    <span>
                      <strong dir="ltr" className="tabular-nums text-ink">{r.v}</strong>{" "}
                      <span className="text-xs text-muted">
                        <bdi dir="ltr">{r.u}</bdi> · {t.range} <bdi dir="ltr">{r.r}</bdi>
                      </span>{" "}
                      <span className={`rounded-full px-2 py-px text-[11px] font-bold ${FLAG_TEXT[r.f]}`}>{flags[r.f]}</span>
                    </span>
                  </span>
                  <span className="block pt-1.5">
                    <span className="block h-[5px] rounded-full bg-hairline/70">
                      <span className={`home-fill block h-full rounded-full ${FLAG_BAR[r.f]}`} style={{ width: `${r.w}%` }} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2.5">
            <div className="rounded-xl border border-hairline border-s-4 border-s-brand bg-surface px-3.5 py-3">
              <p className="text-xs font-bold text-brand">{t.plainTitle}</p>
              <p className="pt-1 text-[15px] leading-relaxed text-ink">
                {t.plainBody}
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-ink px-3.5 py-3 text-white">
              <strong className="font-serif text-4xl text-brand-wash">41.8</strong>
              <span className="text-sm text-white/80">{t.bloodAge}</span>
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl bg-brand-wash px-3.5 py-3">
              <p className="text-xs font-bold text-brand">{t.questionsTitle}</p>
              {t.questions.map((q) => (
                <p key={q} className="flex gap-2 text-sm text-ink">
                  <Check className="size-4 shrink-0 text-brand" aria-hidden />
                  {q}
                </p>
              ))}
            </div>
            <Link href="/upload" className="rounded-full bg-brand px-4 py-3 text-center font-bold text-brand-foreground hover:opacity-95">
              {cta}
            </Link>
            <p className="text-center text-xs text-muted">{t.note}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
