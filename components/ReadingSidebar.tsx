"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CALCULATORS } from "@/lib/calculators/registry";

export interface SidebarLink {
  label: string;
  href: string;
}

/** Shown on pages that have no related list of their own. */
const DEFAULT_RELATED: SidebarLink[] = [
  ...["biological-age", "a1c", "egfr", "cholesterol-ratio"].flatMap((slug) =>
    CALCULATORS.filter((c) => c.slug === slug).map((c) => ({ label: c.short, href: `/calculators/${c.slug}` })),
  ),
  { label: "Hemoglobin", href: "/parameters/hemoglobin" },
  { label: "HbA1c", href: "/parameters/hba1c" },
  { label: "TSH", href: "/parameters/tsh" },
];

const MAX_RELATED = 8;

/**
 * The long-read sidebar (≥ lg only). "On this page" is read from the h2s the
 * reading column actually renders, so no page has to keep a second list in step.
 */
export function ReadingSidebar({ related }: { related?: SidebarLink[] }) {
  const t = useTranslations("readingSidebar");
  const pathname = usePathname();
  const [headings, setHeadings] = useState<{ id: string; text: string }[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const found = Array.from(document.querySelectorAll<HTMLElement>("[data-reading-column] h2"))
        // Skip headings that are not shown (e.g. the mobile-only copy in a disclosure).
        .filter((el) => el.getClientRects().length > 0)
        .map((el, i) => {
          if (!el.id) el.id = `section-${i + 1}`;
          el.style.scrollMarginTop = "1rem";
          return { id: el.id, text: el.textContent?.trim() ?? "" };
        });
      setHeadings(found);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const links = (related && related.length > 0 ? related : DEFAULT_RELATED).slice(0, MAX_RELATED);
  const label = "text-xs font-bold uppercase tracking-widest text-muted";

  return (
    <aside className="hidden lg:block print:hidden" data-testid="reading-sidebar" data-print-hide>
      <div className="sticky top-4 flex max-h-[calc(100vh-2rem)] flex-col gap-4 overflow-y-auto">
        {headings.length > 1 && (
          <nav aria-label={t("onThisPage")} data-testid="sidebar-toc">
            <p className={label}>{t("onThisPage")}</p>
            <ul className="max-h-[40vh] space-y-1.5 overflow-y-auto border-l border-hairline pt-2 text-sm">
              {headings.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="block pl-3 leading-snug text-muted hover:text-brand">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <section className="rounded-xl border border-brand/30 bg-brand-wash p-4" data-testid="sidebar-cta">
          <p className="font-serif text-lg font-semibold text-ink">{t("ctaTitle")}</p>
          <p className="pt-1 text-sm text-muted">{t("ctaBody")}</p>
          <div className="pt-3">
            <Link
              href="/upload"
              className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
            >
              {t("ctaButton")}
            </Link>
          </div>
        </section>
        <nav aria-label={t("related")} data-testid="sidebar-related">
          <p className={label}>{t("related")}</p>
          <ul className="space-y-1.5 pt-2 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-brand hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
