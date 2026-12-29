/** Tiny helpers for the homepage dictionary strings ("{n}" slots and *emphasis*). */
import { createElement, type ReactNode } from "react";

export function fill(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}

/** "of *{n} markers* sit outside" → the starred part is wrapped by `wrap`. */
export function emph(s: string, wrap: (inner: string) => ReactNode, vars: Record<string, string | number> = {}): ReactNode {
  return s.split("*").map((part, i) => {
    const text = fill(part, vars);
    return i % 2 ? createElement("span", { key: i }, wrap(text)) : text;
  });
}

/** Link to the guide in the page's language when it exists, else the English one. */
export function guideHref(guides: Record<string, string>, slug: string): string {
  return guides[slug] ?? `/parameters/${slug}`;
}
