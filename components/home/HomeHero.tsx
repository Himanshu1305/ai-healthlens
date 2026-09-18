"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Star, Check, ShieldCheck, FileText, UserX, ListChecks } from "lucide-react";

/**
 * HomeHero — the redesigned homepage hero (client island for the on-load
 * animations; all vanilla, no animation library):
 *   • the left column fades up element-by-element with a 0.1s stagger on mount;
 *   • the green rule bar under the H1 grows from width 0 → 40px over 0.8s on load;
 *   • the data-flow steps slide in from the left (−12px → 0) with a 0.1s stagger
 *     when the diagram enters the viewport (IntersectionObserver, threshold 0.1).
 * All copy is server-rendered too (the island's first render is SSR), so the hero
 * text is in the static HTML for SEO. Spacing uses space-y (D4: no mt-* here).
 */
const META = ["PDFs and photos", "No sign-up needed", "Any lab worldwide", "Free to start"];

const FLOW = [
  {
    title: "Your report arrives",
    chip: "Encrypted",
    body: "PDF or photo. TATA 1mg, Apollo, NHS, Kaiser — or any lab worldwide.",
    icon: FileText,
  },
  {
    title: "Your identity is removed",
    chip: "Name · DOB · Doctor stripped",
    body: "Only anonymous values reach the AI. Original deleted within seconds.",
    icon: UserX,
  },
  {
    title: "Every parameter explained",
    chip: null,
    body: "Plain language. Your lab's own reference ranges. Context, not diagnosis.",
    icon: ListChecks,
  },
];

const RESULT_TAGS = [
  "What each value means",
  "What's worth discussing",
  "Questions for your doctor",
  "Trends over time",
  "Doctor-ready PDF",
  "In your language",
];

export function HomeHero() {
  const [mounted, setMounted] = useState(false);
  const flowRef = useRef<HTMLOListElement | null>(null);
  const [flowShown, setFlowShown] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const el = flowRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setFlowShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setFlowShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // On-load stagger: fade up, delayed by index.
  const up = (i: number) =>
    ({
      className: `transition-all duration-500 ease-out motion-reduce:transition-none ${
        mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`,
      style: { transitionDelay: `${i * 100}ms` },
    }) as const;

  return (
    <section className="w-full border-b border-hairline bg-surface">
    <div className="grid gap-12 px-6 pb-8 pt-14 sm:pb-10 sm:pt-10 lg:grid-cols-2 lg:items-center">
      {/* Left — copy */}
      <div className="space-y-6">
        <p {...up(0)} className={`${up(0).className} flex flex-wrap items-center gap-2`}>
          <span className="text-sm font-medium uppercase tracking-wide text-brand">Lab report analysis</span>
          <span className="rounded-md bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
            10 languages · Any lab, anywhere
          </span>
        </p>

        <div className="space-y-4">
          <h1 {...up(1)} className={`${up(1).className} font-serif text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl`}>
            Understand the report.
            <br />
            <span className="text-brand">Not just the numbers.</span>
          </h1>

          {/* Green rule bar — grows 0 → 40px over 0.8s on load. */}
          <div
            data-testid="hero-rule"
            style={{ transitionDuration: "800ms" }}
            className={`h-1 rounded-full bg-brand transition-[width] ease-out motion-reduce:transition-none ${
              mounted ? "w-10" : "w-0"
            }`}
          />
        </div>

        <p {...up(2)} className={`${up(2).className} max-w-xl text-lg text-muted`}>
          Your lab prints numbers. We explain what they measure, how they connect, and{" "}
          <strong className="font-semibold text-ink">what&rsquo;s worth a conversation with your doctor</strong> — in
          your language, from any lab, anywhere.
        </p>

        <p {...up(3)} className={`${up(3).className} flex flex-wrap items-center gap-2 text-sm text-muted`}>
          <span className="inline-flex text-brand" aria-hidden>
            {[0, 1, 2, 3, 4].map((s) => (
              <Star key={s} className="size-4 fill-current" />
            ))}
          </span>
          <span>Loved by 10,000+ users · &ldquo;Finally understood my results before my appointment&rdquo;</span>
        </p>

        <div {...up(4)} className={`${up(4).className} flex flex-col gap-3 sm:flex-row sm:items-center`}>
          <Link
            href="/upload"
            data-testid="hero-cta"
            className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
          >
            Analyze a report — free →
          </Link>
          <Link href="#how-it-works" className="inline-flex items-center text-base font-medium text-brand hover:underline">
            See how it works
          </Link>
        </div>

        <ul {...up(5)} className={`${up(5).className} flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted`}>
          {META.map((m) => (
            <li key={m} className="inline-flex items-center gap-1.5">
              <Check className="size-4 shrink-0 text-brand" aria-hidden />
              {m}
            </li>
          ))}
        </ul>
      </div>

      {/* Right — data flow diagram */}
      <div className="space-y-4 lg:pl-4">
        <p className="text-sm font-medium uppercase tracking-wide text-muted" id="how-it-works">
          What happens when you upload
        </p>
        <ol ref={flowRef} className="space-y-3">
          {FLOW.map((step, i) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                data-testid="flow-step"
                style={{ transitionDelay: `${i * 100}ms` }}
                className={`flex gap-3 rounded-xl border border-hairline bg-surface p-4 transition-all duration-500 ease-out motion-reduce:transition-none ${
                  flowShown ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
                }`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{step.title}</span>
                    {step.chip && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                        <ShieldCheck className="size-3" aria-hidden />
                        {step.chip}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <ul className="flex flex-wrap gap-2" data-testid="result-tags">
          {RESULT_TAGS.map((tag) => (
            <li key={tag} className="rounded-md border border-hairline bg-paper px-2.5 py-1 text-xs text-ink">
              {tag}
            </li>
          ))}
        </ul>
      </div>
    </div>
    </section>
  );
}
