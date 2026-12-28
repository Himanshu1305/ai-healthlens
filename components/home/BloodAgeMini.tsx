"use client";

import { useState } from "react";
import Link from "next/link";
import type { HomeDict } from "@/content/home/i18n/types";
import { fill } from "@/lib/i18n/home-format";
import { phenoAge, phenoAgeBand, type PhenoAgeInputs } from "@/lib/calculators/phenoage";

/**
 * BloodAgeMini — a small "try it" for the biological-age calculator on the
 * homepage. Uses the SAME PhenoAge function as /calculators/biological-age; the
 * visitor adjusts age + three values with steppers and the other five inputs are
 * held at stated sample levels (said plainly in the UI). Steppers, not sliders,
 * so it is fully keyboard + screen-reader operable.
 */
const BASE: PhenoAgeInputs = {
  age: 50, albuminGdl: 4.5, creatinineMgdl: 0.9, glucoseMgdl: 90, crpMgL: 1,
  lymphocytePct: 30, mcvFl: 90, rdwPct: 13, alpUL: 70, wbcThousand: 6,
};

type Key = "age" | "glucoseMgdl" | "crpMgL" | "rdwPct";
const ROWS: { k: Key; label?: string; step: number; min: number; max: number; fmt?: (v: number) => string }[] = [
  { k: "age", step: 1, min: 25, max: 85 },
  { k: "glucoseMgdl", step: 10, min: 70, max: 200, fmt: (v) => `${v} mg/dL` },
  { k: "crpMgL", label: "CRP", step: 0.5, min: 0.5, max: 15, fmt: (v) => `${v.toFixed(1)} mg/L` },
  { k: "rdwPct", label: "RDW", step: 0.5, min: 11, max: 18, fmt: (v) => `${v.toFixed(1)} %` },
];

export function BloodAgeMini({ t }: { t: HomeDict["bloodAge"] }) {
  const label = (r: (typeof ROWS)[number]) => r.label ?? (r.k === "age" ? t.age : t.glucose);
  const [vals, setVals] = useState<Record<Key, number>>({ age: 50, glucoseMgdl: 90, crpMgL: 1, rdwPct: 13 });
  const result = phenoAge({ ...BASE, ...vals });
  const gap = result - vals.age;
  const angle = Math.max(-80, Math.min(80, gap * 4));
  const band = t[phenoAgeBand(result, vals.age).key];
  const bump = (r: (typeof ROWS)[number], dir: 1 | -1) =>
    setVals((v) => ({ ...v, [r.k]: +Math.max(r.min, Math.min(r.max, v[r.k] + dir * r.step)).toFixed(1) }));

  return (
    <div className="grid items-center gap-3.5 rounded-2xl bg-ink px-4 py-3.5 text-white sm:grid-cols-[150px_minmax(0,1fr)]" data-testid="blood-age-mini">
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 240 150" width="150" height="94" aria-hidden="true">
          <defs>
            <linearGradient id="home-ba" x1="0" x2="1">
              <stop offset="0" stopColor="var(--status-good)" />
              <stop offset=".55" stopColor="var(--brand-wash)" />
              <stop offset="1" stopColor="var(--status-warn)" />
            </linearGradient>
          </defs>
          <path d="M30 130 A90 90 0 0 1 210 130" fill="none" stroke="url(#home-ba)" strokeWidth="18" strokeLinecap="round" />
          <g style={{ transformOrigin: "120px 130px", transform: `rotate(${angle}deg)`, transition: "transform .5s cubic-bezier(.3,1.4,.5,1)" }}>
            <line x1="120" y1="130" x2="120" y2="52" stroke="white" strokeWidth="5" strokeLinecap="round" />
          </g>
          <circle cx="120" cy="130" r="9" fill="white" />
        </svg>
        <strong className="font-serif text-4xl leading-none" aria-live="polite">
          {Number.isFinite(result) ? result.toFixed(1) : "—"}
        </strong>
        <span className="text-xs text-white/60">{fill(t.caption, { n: vals.age })}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-widest text-brand-wash">{t.tryIt}</span>
        <strong className="text-[15px] leading-snug">{band}</strong>
        {ROWS.map((r) => (
          <div key={r.k} className="flex items-center justify-between gap-2 text-[13px]">
            <span className="text-white/75">{label(r)}</span>
            <span className="flex items-center gap-1.5">
              <button type="button" aria-label={fill(t.lower, { label: label(r) })} onClick={() => bump(r, -1)} className="size-7 rounded-lg border border-white/25 font-bold hover:bg-white/10">
                −
              </button>
              <strong className="min-w-[70px] text-center tabular-nums">{r.fmt ? r.fmt(vals[r.k]) : r.k === "age" ? fill(t.years, { n: vals.age }) : `${vals[r.k]} mg/dL`}</strong>
              <button type="button" aria-label={fill(t.raise, { label: label(r) })} onClick={() => bump(r, 1)} className="size-7 rounded-lg border border-white/25 font-bold hover:bg-white/10">
                +
              </button>
            </span>
          </div>
        ))}
        <span className="text-[11px] text-white/60">
          {t.held}{" "}
          <Link href="/calculators/biological-age" className="font-bold text-brand-wash hover:underline">
            {t.useAll}
          </Link>
        </span>
      </div>
    </div>
  );
}
