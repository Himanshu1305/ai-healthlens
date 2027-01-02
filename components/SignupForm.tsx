"use client";

import { useActionState, useState } from "react";
import { TriangleAlert, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { signUp, type SignupState } from "@/app/signup/actions";
import { isValidEmail, isStrongPassword, isValidName } from "@/lib/auth/validate";
import { countryOptions } from "@/lib/countries";

export function SignupForm({ defaultCountry = "", next = "/dashboard" }: { defaultCountry?: string; next?: string }) {
  const t = useTranslations("signup");
  const [name, setName] = useState("");
  const [country, setCountry] = useState(defaultCountry);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState<SignupState, FormData>(
    signUp,
    {},
  );

  const options = countryOptions(defaultCountry || null);
  const valid =
    isValidName(name) &&
    isValidEmail(email) &&
    isStrongPassword(password) &&
    password === confirm;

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
        state.error === "name"
          ? "errorName"
          : state.error === "email"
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
      <input type="hidden" name="next" value={next} />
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
        <label htmlFor="signup-name" className="mb-1 block text-sm font-medium text-ink">
          {t("nameLabel")}
        </label>
        <input
          id="signup-name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("namePlaceholder")}
          autoComplete="name"
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        />
      </div>
      <div>
        <label htmlFor="signup-country" className="mb-1 block text-sm font-medium text-ink">
          {t("countryLabel")}
        </label>
        <select
          id="signup-country"
          name="country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          data-testid="signup-country"
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        >
          <option value="">{t("countryPlaceholder")}</option>
          {options.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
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
      {/* NIGHT6 Task 10 — educational-email opt-in, ticked by default (a
          communication preference, not health-data consent). Submitted with the
          form and stored server-side on the profile only — never in browser storage. */}
      <label className="flex items-start gap-3 text-sm" data-testid="signup-educational-emails">
        <input
          type="checkbox"
          name="notification_email_educational"
          defaultChecked
          data-testid="signup-educational-emails-checkbox"
          className="size-4 shrink-0 translate-y-0.5 accent-brand"
        />
        <span>
          <span className="font-medium text-ink">{t("educationalEmailsLabel")}</span>
          <span className="block text-muted">{t("educationalEmailsHint")}</span>
        </span>
      </label>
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
