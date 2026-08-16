"use client";

import { useActionState } from "react";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { signInWithPassword, type PasswordState } from "@/app/login/actions";

export function LoginForm({
  next,
  error,
}: {
  next: string;
  error?: boolean;
}) {
  const t = useTranslations("login");
  const [pwState, pwAction, pwPending] = useActionState<PasswordState, FormData>(
    signInWithPassword,
    {},
  );

  return (
    <div className="space-y-5">
      {error && (
        <p
          data-testid="login-error"
          className="flex items-center gap-2 rounded-md border border-status-warn/30 bg-status-warn/5 p-3 text-sm text-status-warn"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {t("errorGeneric")}
        </p>
      )}

      <form action={pwAction} data-testid="password-form" className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <div>
          <label
            htmlFor="login-email"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("emailLabel")}
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            placeholder={t("emailPlaceholder")}
            className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <div>
          <label
            htmlFor="login-password"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("passwordLabel")}
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            required
            className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        {pwState.error && (
          <p className="flex items-center gap-2 text-sm text-status-warn">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {t("errorGeneric")}
          </p>
        )}
        <button
          type="submit"
          disabled={pwPending}
          data-testid="password-submit"
          className="w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:opacity-50"
        >
          {t("passwordSignIn")}
        </button>
      </form>
    </div>
  );
}
