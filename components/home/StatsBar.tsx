"use client";

import { useEffect, useRef, useState } from "react";

interface Stat {
  /** Numeric target to count up to, or null for a static value ("Any"). */
  target: number | null;
  /** Suffix appended after a counted number (e.g. "+"). */
  suffix?: string;
  /** The static display used when target is null. */
  staticValue?: string;
  label: string;
  sub: string;
}

const STATS: Stat[] = [
  { target: 180, suffix: "+", label: "Parameters explained", sub: "CBC · lipid · liver · kidney · oncology" },
  { target: 10, label: "Languages", sub: "Written natively, not translated" },
  { target: 80, suffix: "+", label: "Cross-parameter patterns", sub: "Spots what individual values miss" },
  { target: null, staticValue: "Any", label: "Lab, worldwide", sub: "Not locked to one provider" },
];

/**
 * StatsBar — the full-width green stats band. The server HTML carries the real
 * numbers (so crawlers, no-JS readers and link previews never see "0+"). After
 * hydration, if the band is still below the fold, the numbers reset to 0 and
 * count up to their target over 1200ms when it scrolls into view
 * (IntersectionObserver, threshold 0.5); "Any" stays static. Skipped when the
 * band is already on screen or the reader prefers reduced motion.
 */
export function StatsBar() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [values, setValues] = useState<number[]>(STATS.map((s) => s.target ?? 0));

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen at hydration: keep the real numbers, no animation.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    setValues(STATS.map(() => 0));
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const DURATION = 1200;
        let raf = 0;
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / DURATION);
          // easeOutCubic for a natural settle.
          const eased = 1 - Math.pow(1 - p, 3);
          setValues(STATS.map((s) => (s.target === null ? 0 : Math.round(s.target * eased))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="bg-brand text-brand-foreground" data-testid="stats-bar">
      <div
        ref={ref}
        className="mx-auto grid max-w-[1400px] grid-cols-2 gap-8 px-4 py-12 sm:px-6 sm:py-8 md:grid-cols-4"
      >
        {STATS.map((s, i) => (
          <div key={s.label} data-testid="stat" className="space-y-1">
            <p className="font-serif text-4xl font-bold tabular-nums sm:text-5xl" data-testid="stat-value">
              {s.target === null ? s.staticValue : `${values[i]}${s.suffix ?? ""}`}
            </p>
            <p className="text-sm font-medium">{s.label}</p>
            <p className="text-sm text-brand-foreground/80">{s.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
