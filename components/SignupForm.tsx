"use client";

import { useActionState, useState } from "react";
import { TriangleAlert, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { signUp, type SignupState } from "@/app/signup/actions";
import { isValidEmail, isStrongPassword } from "@/lib/auth/validate";

export function SignupForm() {
  const t = useTranslations("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState<SignupState, FormData>(
    signUp,
    {},
  );

  const valid =
    isValidEmail(email) && isStrongPassword(password) && password === confirm;

  if (state.sent) {
    return (
      <div data-testid="signup-check-email" className="text-center">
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

  const errorMessage = state.error
    ? t(
        state.error === "email"
          ? "errorEmail"
          : state.error === "password"
            ? "errorPassword"
            : state.error === "mismatch"
              ? "errorMismatch"
              : state.error === "exists"
                ? "errorExists"
                : "errorUnknown",
      )
    : null;

  return (
    <form action={action} data-testid="signup-form" className="space-y-4">
      {errorMessage && (
        <p
          data-testid="signup-error"
          className="flex items-center gap-2 rounded-md border border-status-warn/30 bg-status-warn/5 p-3 text-sm text-status-warn"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {errorMessage}
        </p>
      )}
      <div>
        <label htmlFor="signup-email" className="mb-1 block text-sm font-medium text-ink">
          {t("emailLabel")}
        </label>
        <input
          id="signup-email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        />
      </div>
      <div>
        <label htmlFor="signup-password" className="mb-1 block text-sm font-medium text-ink">
          {t("passwordLabel")}
        </label>
        <input
          id="signup-password"
          name="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        />
      </div>
      <div>
        <label htmlFor="signup-confirm" className="mb-1 block text-sm font-medium text-ink">
          {t("confirmLabel")}
        </label>
        <div className="space-y-1">
          <input
            id="signup-confirm"
            name="confirm"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
          />
          {confirm.length > 0 && password !== confirm && (
            <p className="text-xs text-status-warn">{t("errorMismatch")}</p>
          )}
        </div>
      </div>
      <button
        type="submit"
        data-testid="signup-submit"
        disabled={!valid || pending}
        aria-disabled={!valid || pending}
        className="w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
