"use client";

import { useActionState, useState, useTransition } from "react";
import { TriangleAlert, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  sendMagicLink,
  signInWithPassword,
  type PasswordState,
} from "@/app/login/actions";

export function LoginForm({
  next,
  error,
}: {
  next: string;
  error?: boolean;
}) {
  const t = useTranslations("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [, startTransition] = useTransition();
  const [pwState, pwAction, pwPending] = useActionState<PasswordState, FormData>(
    signInWithPassword,
    {},
  );

  if (sent) {
    return (
      <div data-testid="check-email" className="text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-brand/10 text-brand">
          <Mail className="size-6" aria-hidden />
        </span>
        <h2 className="mt-4 font-serif text-xl font-semibold text-ink">
          {t("checkEmailTitle")}
        </h2>
        <p className="mt-2 text-muted">{t("checkEmailBody", { email })}</p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 text-sm text-brand hover:underline"
        >
          {t("checkEmailHint")}
        </button>
      </div>
    );
  }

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

      {/* Magic link */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!email) return;
          setSent(true);
          startTransition(() => {
            void sendMagicLink(email, next);
          });
        }}
        className="space-y-3"
      >
        <label htmlFor="magic-email" className="block text-sm font-medium text-ink">
          {t("emailLabel")}
        </label>
        <input
          id="magic-email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        />
        <button
          type="submit"
          className="w-full rounded-md border border-brand px-4 py-2.5 text-sm font-medium text-brand hover:bg-brand/5"
        >
          {t("sendMagicLink")}
        </button>
      </form>

      {/* Tertiary: password (collapsed) */}
      <div>
        <button
          type="button"
          data-testid="password-toggle"
          onClick={() => setShowPassword((v) => !v)}
          className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {t("passwordToggle")}
        </button>

        {showPassword && (
          <form action={pwAction} data-testid="password-form" className="mt-3 space-y-3">
            <input type="hidden" name="next" value={next} />
            <input
              name="email"
              type="email"
              required
              placeholder={t("emailPlaceholder")}
              className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              name="password"
              type="password"
              required
              placeholder={t("passwordLabel")}
              className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
            />
            {pwState.error && (
              <p className="flex items-center gap-2 text-sm text-status-warn">
                <TriangleAlert className="size-4 shrink-0" aria-hidden />
                {t("errorGeneric")}
              </p>
            )}
            <button
              type="submit"
              disabled={pwPending}
              className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:opacity-95 disabled:opacity-50"
            >
              {t("passwordSignIn")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
