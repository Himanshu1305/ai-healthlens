"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export default function ResultsError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("results");
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
      <h1 className="font-serif text-2xl font-semibold text-ink">
        {t("loadErrorTitle")}
      </h1>
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("loadErrorTryAgain")}
        </button>
        <Link
          href="/dashboard"
          className="rounded-md border border-hairline px-5 py-3 text-sm font-medium text-ink hover:bg-surface"
        >
          {t("loadErrorDashboard")}
        </Link>
      </div>
    </div>
  );
}
