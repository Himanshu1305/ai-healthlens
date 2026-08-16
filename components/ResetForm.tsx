"use client";

import { useActionState, useState } from "react";
import { TriangleAlert, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { sendResetLink, type ResetState } from "@/app/reset-password/actions";
import { isValidEmail } from "@/lib/auth/validate";

export function ResetForm() {
  const t = useTranslations("reset");
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState<ResetState, FormData>(
    sendResetLink,
    {},
  );

  if (state.sent) {
    return (
      <div data-testid="reset-check-email" className="text-center">
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-brand/10 text-brand">
          <Mail className="size-6" aria-hidden />
        </span>
        <h2 className="mb-2 font-serif text-xl font-semibold text-ink">
          {t("checkEmailTitle")}
        </h2>
        <p className="text-muted">
          {t("checkEmailBody", { email: state.email ?? email })}
        </p>
      </div>
    );
  }

  return (
    <form action={action} data-testid="reset-form" className="space-y-4">
      {state.error === "email" && (
        <p className="flex items-center gap-2 text-sm text-status-warn">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {t("errorEmail")}
        </p>
      )}
      <div>
        <label htmlFor="reset-email" className="mb-1 block text-sm font-medium text-ink">
          {t("emailLabel")}
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        />
      </div>
      <button
        type="submit"
        data-testid="reset-submit"
        disabled={!isValidEmail(email) || pending}
        aria-disabled={!isValidEmail(email) || pending}
        className="w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
