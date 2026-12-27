"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X, Check } from "lucide-react";

type Flag = "Low" | "High" | "Borderline" | "Normal";

/** An illustrative sample report (not anyone's data), shown so visitors can see the product without uploading. */
const ROWS: { n: string; v: string; u: string; r: string; f: Flag; w: number; slug: string }[] = [
  { n: "Haemoglobin", v: "11.2", u: "g/dL", r: "12–15", f: "Low", w: 36, slug: "hemoglobin" },
  { n: "Ferritin", v: "12", u: "ng/mL", r: "15–150", f: "Low", w: 20, slug: "ferritin" },
  { n: "Vitamin D", v: "18", u: "ng/mL", r: "30–100", f: "Low", w: 30, slug: "vitamin-d-25-oh" },
  { n: "LDL cholesterol", v: "132", u: "mg/dL", r: "< 100", f: "High", w: 74, slug: "ldl-cholesterol" },
  { n: "Triglycerides", v: "180", u: "mg/dL", r: "< 150", f: "High", w: 70, slug: "triglycerides" },
  { n: "HbA1c", v: "6.1", u: "%", r: "< 5.7", f: "Borderline", w: 62, slug: "hba1c" },
  { n: "TSH", v: "2.1", u: "mIU/L", r: "0.4–4.0", f: "Normal", w: 48, slug: "tsh" },
  { n: "Creatinine", v: "0.9", u: "mg/dL", r: "0.6–1.1", f: "Normal", w: 50, slug: "creatinine" },
];

const QUESTIONS = [
  "Should my iron and vitamin D be rechecked?",
  "Is my LDL worth lowering, and how?",
  "How often should I repeat HbA1c?",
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
export function SampleReport({ open, onClose, cta }: { open: boolean; onClose: () => void; cta: string }) {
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
              Sample report · CBC, lipids, thyroid, sugar, vitamin D
            </h2>
            <p className="text-[13px] text-muted">An example report · every value checked against the lab’s own range</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close sample report"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-hairline bg-surface text-ink hover:border-brand"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="grid gap-3.5 p-4 md:grid-cols-[1.4fr_1fr]">
          <ul className="flex flex-col gap-2">
            {ROWS.map((r) => (
              <li key={r.n}>
                <Link href={`/parameters/${r.slug}`} className="block rounded-xl border border-hairline bg-surface px-3 py-2.5 hover:border-brand">
                  <span className="flex flex-wrap justify-between gap-2 text-sm">
                    <strong className="text-ink">{r.n}</strong>
                    <span>
                      <strong className="tabular-nums text-ink">{r.v}</strong>{" "}
                      <span className="text-xs text-muted">
                        {r.u} · range {r.r}
                      </span>{" "}
                      <span className={`rounded-full px-2 py-px text-[11px] font-bold ${FLAG_TEXT[r.f]}`}>{r.f}</span>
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
            <div className="rounded-xl border border-hairline border-l-4 border-l-brand bg-surface px-3.5 py-3">
              <p className="text-xs font-bold text-brand">IN PLAIN WORDS</p>
              <p className="pt-1 text-[15px] leading-relaxed text-ink">
                Haemoglobin, ferritin and vitamin D are below this lab’s range, which often go together. LDL and
                triglycerides are above it, and HbA1c sits just above. Thyroid values are inside the range.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-ink px-3.5 py-3 text-white">
              <strong className="font-serif text-4xl text-brand-wash">41.8</strong>
              <span className="text-sm text-white/80">Blood age for a 50-year-old, from 9 routine values (PhenoAge formula)</span>
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl bg-brand-wash px-3.5 py-3">
              <p className="text-xs font-bold text-brand">QUESTIONS FOR YOUR DOCTOR</p>
              {QUESTIONS.map((q) => (
                <p key={q} className="flex gap-2 text-sm text-ink">
                  <Check className="size-4 shrink-0 text-brand" aria-hidden />
                  {q}
                </p>
              ))}
            </div>
            <Link href="/upload" className="rounded-full bg-brand px-4 py-3 text-center font-bold text-brand-foreground hover:opacity-95">
              {cta}
            </Link>
            <p className="text-center text-xs text-muted">Sample data · educational only, not a diagnosis</p>
          </div>
        </div>
      </div>
    </div>
  );
}
