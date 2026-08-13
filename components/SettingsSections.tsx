"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import {
  updateProfileAction,
  setConsentAction,
  deleteAccountAction,
  type ProfileState,
  type DeleteState,
} from "@/app/(app)/settings/actions";
import type { ConsentPurpose } from "@/lib/consent/write";

const PURPOSES: ConsentPurpose[] = ["analysis", "longitudinal_storage", "email"];

export function SettingsSections({
  displayName,
  email,
  language,
  consents,
}: {
  displayName: string;
  email: string;
  language: string;
  consents: Record<ConsentPurpose, boolean>;
}) {
  const t = useTranslations("settings");
  const [profileState, profileAction, profilePending] = useActionState<ProfileState, FormData>(
    updateProfileAction,
    {},
  );
  const [deleteState, deleteAction, deletePending] = useActionState<DeleteState, FormData>(
    deleteAccountAction,
    {},
  );
  const [confirmWithdraw, setConfirmWithdraw] = useState<ConsentPurpose | null>(null);

  return (
    <div className="space-y-10">
      {/* Profile */}
      <section>
        <h2 className="font-serif text-xl font-semibold text-ink">{t("profileTitle")}</h2>
        <form action={profileAction} className="mt-4 space-y-4">
          <div>
            <label htmlFor="display_name" className="block text-sm font-medium text-ink">
              {t("displayName")}
            </label>
            <input
              id="display_name"
              name="display_name"
              defaultValue={displayName}
              className="mt-1 w-full rounded-md border border-hairline px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">{t("email")}</label>
            <input
              value={email}
              readOnly
              className="mt-1 w-full cursor-not-allowed rounded-md border border-hairline bg-paper px-3 py-2 text-muted"
            />
          </div>
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-ink">
              {t("language")}
            </label>
            <select
              id="language"
              name="language"
              defaultValue={language}
              className="mt-1 w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink"
            >
              <option value="en">{t("languageEnglish")}</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={profilePending}
              className="rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:opacity-50"
            >
              {t("save")}
            </button>
            {profileState.ok && <span className="text-sm text-status-good">{t("saved")}</span>}
          </div>
        </form>
      </section>

      {/* Privacy choices */}
      <section>
        <h2 className="font-serif text-xl font-semibold text-ink">{t("privacyTitle")}</h2>
        <ul className="mt-4 space-y-3">
          {PURPOSES.map((p) => {
            const granted = consents[p];
            return (
              <li
                key={p}
                className="rounded-lg border border-hairline bg-surface p-4"
                data-testid={`consent-${p}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-ink">{t(`purpose_${p}` as "purpose_analysis")}</span>
                  <span className={granted ? "text-sm font-medium text-status-good" : "text-sm text-muted"}>
                    {granted ? t("granted") : t("notGranted")}
                  </span>
                </div>

                {granted ? (
                  confirmWithdraw === p ? (
                    <div className="mt-3">
                      <p className="text-sm text-muted">{t("withdrawConfirm")}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <form action={setConsentAction}>
                          <input type="hidden" name="purpose" value={p} />
                          <input type="hidden" name="granted" value="false" />
                          <button className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-paper">
                            {t("confirm")}
                          </button>
                        </form>
                        <button
                          type="button"
                          onClick={() => setConfirmWithdraw(null)}
                          className="text-xs text-muted hover:text-ink"
                        >
                          {t("cancel")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmWithdraw(p)}
                      className="mt-2 text-sm text-muted underline-offset-2 hover:text-ink hover:underline"
                    >
                      {t("withdraw")}
                    </button>
                  )
                ) : (
                  <form action={setConsentAction} className="mt-2">
                    <input type="hidden" name="purpose" value={p} />
                    <input type="hidden" name="granted" value="true" />
                    <button className="text-sm text-brand hover:underline">{t("enable")}</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Delete account — the one place red is a UI action, not a health flag */}
      <section>
        <div className="rounded-lg border border-status-critical/40 bg-status-critical/5 p-5">
          <h2 className="font-serif text-xl font-semibold text-status-critical">
            {t("deleteTitle")}
          </h2>
          <p className="mt-2 text-sm text-ink">{t("deleteWarning")}</p>
          <form action={deleteAction} className="mt-4 space-y-3">
            <input
              name="confirm"
              placeholder={t("deletePrompt")}
              className="w-full rounded-md border border-hairline px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-status-critical"
            />
            {deleteState.error && (
              <p className="text-sm text-status-critical">{t("deleteError")}</p>
            )}
            <button
              type="submit"
              disabled={deletePending}
              className="rounded-md bg-status-critical px-5 py-2.5 text-sm font-medium text-white hover:opacity-95 disabled:opacity-50"
            >
              {t("deleteButton")}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
