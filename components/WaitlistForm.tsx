"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { joinWaitlistAction, type WaitlistState } from "@/app/(app)/settings/billing/actions";

export function WaitlistForm({ plan }: { plan: string }) {
  const t = useTranslations("billing");
  const [state, action, pending] = useActionState<WaitlistState, FormData>(
    joinWaitlistAction,
    {},
  );

  if (state.ok) {
    return <p className="mt-3 text-sm text-status-good">{t("joined")}</p>;
  }

  return (
    <form action={action} className="mt-3 space-y-2">
      <p className="text-xs text-muted">{t("comingSoon")}</p>
      <input type="hidden" name="plan" value={plan} />
      <input
        name="email"
        type="email"
        required
        placeholder={t("emailPlaceholder")}
        className="w-full rounded-md border border-hairline px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-brand"
      />
      {state.error === "email" && (
        <p className="text-xs text-status-warn">{t("invalidEmail")}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md border border-brand px-4 py-2 text-sm font-medium text-brand hover:bg-brand/5 disabled:opacity-50"
      >
        {t("join")}
      </button>
    </form>
  );
}
