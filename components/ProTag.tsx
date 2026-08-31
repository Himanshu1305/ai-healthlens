"use client";

import { useTranslations } from "next-intl";

/**
 * ProTag — a small, calm plan indicator for paid users (Phase 1.1). It uses the
 * botanical accent, NEVER the critical-red token (red is reserved for critical
 * medical values). A plan indicator is not a medical status, so it is text-only
 * — no status icon. It is not a gamification device; it simply names the plan.
 * Callers decide visibility (proTagVisible); this only paints.
 */
export function ProTag() {
  const t = useTranslations("nav");
  return (
    <span
      data-testid="pro-tag"
      aria-label={t("proTagAria")}
      className="inline-flex items-center rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand"
    >
      {t("proTag")}
    </span>
  );
}
