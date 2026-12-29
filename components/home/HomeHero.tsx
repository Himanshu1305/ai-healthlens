"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { ORBIT_TOPICS, type MarkerFlag } from "@/content/home/orbit";
import type { HomeDict } from "@/content/home/i18n/types";
import { emph, fill, guideHref } from "@/lib/i18n/home-format";
import { TopicArt } from "@/components/home/TopicArt";
import { TestSearch, type SearchItem } from "@/components/home/TestSearch";
import { SampleReport, FLAG_TEXT } from "@/components/home/SampleReport";

/**
 * HomeHero — the "health in orbit" homepage hero (client island).
 *
 * Seven health topics (tabs). Each shows an animated illustration in the centre
 * with its lab markers orbiting it; tapping a marker shows what it measures and a
 * question to bring to a doctor, with a link to the full guide. Every value is a
 * labelled SAMPLE. The H1 is the brand tagline ("Understand the report. Not just
 * the numbers."). Every word comes from the page's dictionary
 * (content/home/i18n/<lang>.ts): "/" is English, /hi /ta … are native. The
 * topics advance on their own until the visitor interacts or presses Pause, and
 * never under prefers-reduced-motion (WCAG 2.2.2). First render is SSR, so all
 * copy is in the static HTML.
 */
const RING = 222;
const CENTRE = 280;

const LINE_COLOR: Record<MarkerFlag, string> = {
  Low: "var(--status-warn)",
  High: "var(--status-warn)",
  Borderline: "var(--status-warn)",
  Normal: "var(--status-good)",
};

export function HomeHero({
  lang,
  dict,
  guides,
  searchItems,
  counts,
}: {
  lang: string;
  dict: Pick<HomeDict, "hero" | "flags" | "topics" | "search" | "sample">;
  /** English slug → this language's guide page (empty on the English homepage). */
  guides: Record<string, string>;
  searchItems: SearchItem[];
  counts: Record<string, number>;
}) {
  const { hero: t, flags } = dict;

  const [ti, setTi] = useState(0);
  const [mi, setMi] = useState(0);
  const [si, setSi] = useState(false);
  const [touched, setTouched] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sample, setSample] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (paused || touched || sample) return;
    const id = window.setInterval(() => {
      setTi((x) => (x + 1) % ORBIT_TOPICS.length);
      setMi(0);
    }, 6000);
    return () => window.clearInterval(id);
  }, [paused, touched, sample]);

  const closeSample = useCallback(() => setSample(false), []);

  const topic = ORBIT_TOPICS[ti];
  const tt = dict.topics[topic.key];
  const markers = topic.markers;
  const m = markers[Math.min(mi, markers.length - 1)];
  const [mName, mWhy, mAsk] = tt.markers[m.slug];
  const flagged = markers.filter((x) => x.flag !== "Normal").length;
  const pos = markers.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / markers.length;
    return [Math.round(CENTRE + RING * Math.cos(a)), Math.round(CENTRE + RING * Math.sin(a))];
  });
  const [mv, mu] = si ? m.si : m.us;

  return (
    <section className="w-full border-b border-hairline bg-paper" data-testid="home-hero">
      <div className="mx-auto max-w-[1560px] px-5 pb-5 pt-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div role="tablist" aria-label={t.topicsAria} className="-mx-5 flex max-w-[100vw] gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 sm:pb-0">
            {ORBIT_TOPICS.map((tp, i) => {
              const on = i === ti;
              return (
                <button
                  key={tp.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls="home-orbit-panel"
                  onClick={() => {
                    setTi(i);
                    setMi(0);
                    setTouched(true);
                  }}
                  className={`flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[15px] font-bold transition ${
                    on ? "text-white shadow-md" : "border-hairline bg-surface text-ink hover:border-brand"
                  }`}
                  style={on ? { background: tp.color, borderColor: tp.color } : undefined}
                >
                  <span className="size-2.5 rounded-full" style={{ background: on ? "white" : tp.color }} aria-hidden />
                  {dict.topics[tp.key].label}
                  <span className={`rounded-full px-1.5 text-xs ${on ? "bg-white/25" : "bg-paper text-muted"}`}>
                    {counts[tp.system] ?? ""}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setPaused((p) => !p);
              setTouched(false);
            }}
            className="flex min-h-[42px] items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted hover:text-ink"
            aria-pressed={paused || touched}
          >
            {paused || touched ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
            {paused || touched ? t.playTour : t.pauseTour}
          </button>
        </div>

        <div className="grid items-center gap-6 pt-3 lg:grid-cols-[minmax(0,1fr)_470px_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <h1 className="font-serif text-[clamp(26px,2.6vw,36px)] font-bold leading-tight text-brand">
              {t.tagline[0]} <span className="text-ink">{t.tagline[1]}</span>
            </h1>
            <p className="font-serif text-[clamp(22px,2.2vw,30px)] font-bold leading-tight text-ink">
              {emph(tt.headline, (w) => <em style={{ color: topic.color }}>{w}</em>)}
            </p>
            <p className="text-[17px] leading-normal text-muted">{tt.intro}</p>
            <TestSearch t={dict.search} items={searchItems} guides={guides} />
            <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface px-3.5 py-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl text-xl font-extrabold text-white" style={{ background: topic.color }}>
                {flagged}
              </span>
              <span className="text-[15px] text-muted">
                {emph(t.flagged, (w) => <strong className="text-ink">{w}</strong>, { n: markers.length })}{" "}
                <Link href={`/systems/${topic.system}`} className="font-semibold text-brand hover:underline">
                  {fill(tt.allGuides, { n: counts[topic.system] ?? "" })}
                </Link>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/upload"
                data-testid="hero-cta"
                className="rounded-full bg-brand px-5 py-3.5 text-[17px] font-bold text-brand-foreground shadow-lg shadow-brand/30 hover:opacity-95"
              >
                {t.cta}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSample(true);
                  setTouched(true);
                }}
                className="min-h-[48px] rounded-full border-[1.5px] border-ink bg-surface px-5 text-base font-bold text-ink hover:border-brand hover:text-brand"
              >
                {t.trySample}
              </button>
            </div>
            <p className="text-[13px] text-muted">
              {t.sampleNote}
              {t.guides && (
                <>
                  {" · "}
                  <Link href={`/${lang}/parameters`} className="font-semibold text-brand hover:underline">
                    {t.guides} {lang === "ar" ? "←" : "→"}
                  </Link>
                </>
              )}
            </p>
          </div>

          <div id="home-orbit-panel" role="tabpanel" aria-label={tt.markersAria}>
            {/* Phones — a compact panel instead of the 560px orbit (Dec 2026): the
                topic art in the first cell and the markers as a tappable 3-column
                grid, about half the orbit's height. Same state, same taps. */}
            <ul className="grid grid-cols-3 gap-1.5 sm:hidden" data-testid="home-orbit-compact">
              <li
                className="grid h-[60px] place-items-center overflow-hidden rounded-2xl"
                style={{ background: `radial-gradient(circle, ${topic.color}33, transparent 75%)` }}
                aria-hidden
              >
                <div style={{ zoom: 0.29 }}>
                  <TopicArt topic={topic} uid="home-m" />
                </div>
              </li>
              {markers.map((x, i) => {
                const on = i === mi;
                const [v, u] = si ? x.si : x.us;
                return (
                  <li key={`${topic.key}-${x.slug}-m`}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setMi(i);
                        setTouched(true);
                      }}
                      className={`home-in flex h-[60px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-center ${
                        on ? "border-2 bg-ink text-white" : "border border-hairline bg-surface text-ink"
                      }`}
                      style={{ animationDelay: `${i * 0.05}s`, borderColor: on ? topic.color : undefined }}
                    >
                      <span className="w-full truncate text-[11px] font-bold opacity-80">{tt.markers[x.slug][0]}</span>
                      <strong dir="ltr" className="text-sm leading-none tabular-nums">
                        {v} <span className="text-[10px] font-medium opacity-75">{u}</span>
                      </strong>
                      <span className={`rounded-full px-1.5 text-[10px] font-bold leading-tight ${on ? "bg-white/20 text-white" : FLAG_TEXT[x.flag]}`}>{flags[x.flag]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="hidden justify-center sm:flex">
              <div dir="ltr" className="home-orbit relative size-[560px]">
                <div className="home-spin-slow absolute left-10 top-10 size-[480px] rounded-full border border-dashed border-hairline" aria-hidden />
                <div
                  className="home-glow absolute left-[150px] top-[150px] size-[260px] rounded-full"
                  style={{ background: `radial-gradient(circle, ${topic.color}33, transparent 70%)` }}
                  aria-hidden
                />
                <svg width="560" height="560" className="absolute inset-0" aria-hidden>
                  {markers.map((x, i) => (
                    <line
                      key={`${topic.key}-${x.slug}-l`}
                      x1={CENTRE}
                      y1={CENTRE}
                      x2={pos[i][0]}
                      y2={pos[i][1]}
                      stroke={LINE_COLOR[x.flag]}
                      strokeOpacity={x.flag === "Normal" ? 0.45 : 0.85}
                      strokeWidth={i === mi ? 3 : 2}
                      strokeDasharray="4 8"
                      strokeLinecap="round"
                      className="home-dash"
                    />
                  ))}
                </svg>
                <div className="absolute left-[180px] top-[170px] grid h-[220px] w-[200px] place-items-center">
                  <TopicArt topic={topic} />
                </div>
                {markers.map((x, i) => {
                  const on = i === mi;
                  const [v, u] = si ? x.si : x.us;
                  return (
                    <button
                      key={`${topic.key}-${x.slug}`}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setMi(i);
                        setTouched(true);
                      }}
                      className={`home-pop absolute flex min-w-[112px] max-w-[132px] flex-col items-center gap-0.5 rounded-2xl px-2.5 py-2 text-center shadow-lg transition hover:scale-110 ${
                        on ? "border-2 bg-ink text-white" : "border border-hairline bg-surface text-ink"
                      }`}
                      style={{
                        left: pos[i][0],
                        top: pos[i][1],
                        transform: "translate(-50%, -50%)",
                        animationDelay: `${i * 0.07}s`,
                        borderColor: on ? topic.color : undefined,
                      }}
                    >
                      <span className="text-xs font-bold opacity-80">{tt.markers[x.slug][0]}</span>
                      <strong dir="ltr" className="text-[17px] tabular-nums">
                        {v} <span className="text-[11px] font-medium opacity-75">{u}</span>
                      </strong>
                      <span className={`rounded-full px-2 text-[11px] font-bold ${on ? "bg-white/20 text-white" : FLAG_TEXT[x.flag]}`}>{flags[x.flag]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div aria-live="polite" key={`${topic.key}-${mi}`} className="home-in flex flex-col gap-2.5 rounded-3xl border border-hairline bg-surface p-[18px] shadow-xl shadow-ink/5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-brand">{tt.eyebrow}</span>
              <span className="rounded-md bg-paper px-2 py-0.5 text-xs text-muted">{t.sample}</span>
            </div>
            <h2 className="font-serif text-[26px] font-bold leading-tight text-ink">{mName}</h2>
            <p className="flex items-baseline gap-2.5">
              <span dir="ltr" className="text-[34px] font-bold tabular-nums text-ink">{mv}</span>
              <span dir="ltr" className="text-muted">{mu}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${FLAG_TEXT[m.flag]}`}>{flags[m.flag]}</span>
            </p>
            <div>
              <p className="text-[13px] font-bold uppercase text-muted">{t.whyTitle}</p>
              <p className="pt-1 text-base leading-normal text-ink">{mWhy}</p>
            </div>
            <div className="rounded-2xl bg-brand-wash px-3.5 py-3">
              <p className="text-[13px] font-bold uppercase text-brand">{t.askTitle}</p>
              <p className="pt-1 text-[15px] leading-snug text-ink">“{mAsk}”</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={guideHref(guides, m.slug)} className="font-bold text-brand hover:underline">
                {fill(t.readGuide, { name: mName })}
              </Link>
              <div role="group" aria-label={t.unitsAria} className="flex rounded-full bg-paper p-[3px]">
                {(
                  [
                    [t.usUnits, false],
                    [t.siUnits, true],
                  ] as const
                ).map(([label, v]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={si === v}
                    onClick={() => setSi(v)}
                    className={`min-h-[30px] rounded-full px-2.5 text-[13px] ${si === v ? "bg-brand font-bold text-white" : "text-ink"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <SampleReport open={sample} onClose={closeSample} cta={t.cta} t={dict.sample} flags={flags} guides={guides} />
    </section>
  );
}
