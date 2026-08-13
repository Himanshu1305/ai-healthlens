"use client";

import { useActionState, useState, useTransition } from "react";
import { TriangleAlert, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  signInWithGoogle,
  sendMagicLink,
  signInWithPassword,
  type PasswordState,
} from "@/app/login/actions";

function GoogleIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.15-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.85 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.67-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.67 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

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

      {/* Primary: Google */}
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          data-testid="google-signin"
          className="flex w-full items-center justify-center gap-3 rounded-md bg-brand px-4 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          <span className="rounded-sm bg-surface p-1">
            <GoogleIcon />
          </span>
          {t("google")}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-hairline" />
        {t("or")}
        <span className="h-px flex-1 bg-hairline" />
      </div>

      {/* Secondary: magic link */}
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
