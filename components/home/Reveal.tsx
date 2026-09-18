"use client";

import { useEffect, useRef, useState, type ElementType } from "react";

/**
 * Reveal — a vanilla IntersectionObserver fade-up wrapper (no animation library),
 * for the homepage redesign. When the element scrolls into view (once), it fades
 * from opacity-0 + translate-y-3 to its resting position. `delayMs` staggers items
 * in a group (each item observes itself, so a grid that enters together animates
 * with its per-item transition-delay). Respects prefers-reduced-motion by simply
 * rendering shown when the observer is unavailable.
 */
export function Reveal({
  children,
  className = "",
  delayMs = 0,
  threshold = 0.12,
  as: Tag = "div",
  testId,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  threshold?: number;
  as?: ElementType;
  testId?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <Tag
      ref={ref}
      data-shown={shown ? "true" : "false"}
      data-testid={testId}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={[
        "transition-all duration-500 ease-out motion-reduce:transition-none",
        shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        className,
      ].join(" ")}
    >
      {children}
    </Tag>
  );
}
