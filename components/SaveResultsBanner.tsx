"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, LineChart } from "lucide-react";
import { useTranslations } from "next-intl";

const KEY = "save-banner-dismissed";

/** Non-blocking, dismissible save prompt for unauthenticated viewers. */
export function SaveResultsBanner({ authed }: { authed: boolean }) {
  const t = useTranslations("results");
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (authed) return;
    try {
      setHidden(sessionStorage.getItem(KEY) === "1");
    } catch {
      setHidden(false);
    }
  }, [authed]);

  if (authed || hidden) return null;

  return (
    <div
      data-testid="save-banner"
      className="flex items-center gap-3 rounded-lg border border-hairline bg-surface px-4 py-3 text-sm"
    >
      <LineChart className="size-5 shrink-0 text-brand" aria-hidden />
      <p className="flex-1 text-ink">
        <span className="font-medium">{t("saveTitle")}</span>{" "}
        <span className="text-muted">{t("saveBody")}</span>
      </p>
      <Link
        href="/login?next=%2Fdashboard"
        className="rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground hover:opacity-95"
      >
        {t("saveCta")}
      </Link>
      <button
        type="button"
        aria-label={t("saveDismiss")}
        data-testid="save-banner-dismiss"
        onClick={() => {
          try {
            sessionStorage.setItem(KEY, "1");
          } catch {
            /* ignore */
          }
          setHidden(true);
        }}
        className="text-muted hover:text-ink"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
