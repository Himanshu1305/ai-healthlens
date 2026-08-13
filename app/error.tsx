"use client";

import Link from "next/link";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");
  const d = useTranslations("disclaimer");
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
      <h1 className="font-serif text-2xl font-semibold text-ink">
        {t("genericTitle")}
      </h1>
      <p className="mt-2 text-muted">{t("genericBody")}</p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("tryAgain")}
        </button>
        <Link
          href="/"
          className="rounded-md border border-hairline px-5 py-3 text-sm font-medium text-ink hover:bg-surface"
        >
          {t("backHome")}
        </Link>
      </div>
      <p
        data-testid="medical-disclaimer"
        className="mt-10 inline-flex items-center justify-center gap-2 text-sm text-muted"
      >
        <Info className="size-4 shrink-0" aria-hidden />
        {d("inline")}
      </p>
    </div>
  );
}
