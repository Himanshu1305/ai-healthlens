"use client";

import { useActionState, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { updatePassword, type ConfirmState } from "@/app/reset-password/confirm/actions";
import { isStrongPassword } from "@/lib/auth/validate";

export function ResetConfirmForm() {
  const t = useTranslations("reset");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState<ConfirmState, FormData>(
    updatePassword,
    {},
  );

  const valid = isStrongPassword(password) && password === confirm;
  const errorMessage = state.error
    ? t(
        state.error === "password"
          ? "errorPassword"
          : state.error === "mismatch"
            ? "errorMismatch"
            : "errorUnknown",
      )
    : null;

  return (
    <form action={action} data-testid="reset-confirm-form" className="space-y-4">
      {errorMessage && (
        <p className="flex items-center gap-2 rounded-md border border-status-warn/30 bg-status-warn/5 p-3 text-sm text-status-warn">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {errorMessage}
        </p>
      )}
      <div>
        <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-ink">
          {t("passwordLabel")}
        </label>
        <input
          id="new-password"
          name="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-md border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-brand"
        />
      </div>
      <div>
        <label htmlFor="new-confirm" className="mb-1 block text-sm font-medium text-ink">
          {t("confirmLabel")}
        </label>
        <div className="space-y-1">
          <input
            id="new-confirm"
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
        data-testid="reset-confirm-submit"
        disabled={!valid || pending}
        aria-disabled={!valid || pending}
        className="w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("confirmSubmit")}
      </button>
    </form>
  );
}
