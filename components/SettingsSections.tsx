"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import {
  updateProfileAction,
  setConsentAction,
  setReminderPreferenceAction,
  setAiChatConsentAction,
  deleteAccountAction,
  type ProfileState,
  type DeleteState,
} from "@/app/(app)/settings/actions";
import type { ConsentPurpose } from "@/lib/consent/write";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { countryOptions } from "@/lib/countries";

const PURPOSES: ConsentPurpose[] = ["analysis", "longitudinal_storage", "email"];

export function SettingsSections({
  displayName,
  country = "",
  email,
  language,
  consents,
  reminderEnabled = false,
  aiChatEnabled = false,
  retestEntitled = true,
}: {
  displayName: string;
  country?: string;
  email: string;
  language: string;
  consents: Record<ConsentPurpose, boolean>;
  reminderEnabled?: boolean;
  aiChatEnabled?: boolean;
  retestEntitled?: boolean;
}) {
  const t = useTranslations("settings");
  const tr = useTranslations("settingsReminders");
  const ta = useTranslations("settingsAssistant");
  const g = useTranslations("gating");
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
        <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{t("profileTitle")}</h2>
        <form action={profileAction} className="space-y-4">
          <div>
            <label htmlFor="display_name" className="mb-1 block text-sm font-medium text-ink">
              {t("displayName")}
            </label>
            <input
              id="display_name"
              name="display_name"
              defaultValue={displayName}
              required
              className="w-full rounded-md border border-hairline px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-brand"
            />
            {profileState.error === "name" && (
              <p className="pt-1 text-sm text-status-warn">{t("nameError")}</p>
            )}
          </div>
          <div>
            <label htmlFor="settings-country" className="mb-1 block text-sm font-medium text-ink">
              {t("country")}
            </label>
            <select
              id="settings-country"
              name="country"
              defaultValue={country}
              data-testid="settings-country"
              className="w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink"
            >
              <option value="">{t("countryPlaceholder")}</option>
              {countryOptions(country || null).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">{t("email")}</label>
            <input
              value={email}
              readOnly
              className="w-full cursor-not-allowed rounded-md border border-hairline bg-paper px-3 py-2 text-muted"
            />
          </div>
          <div>
            <label htmlFor="language" className="mb-1 block text-sm font-medium text-ink">
              {t("language")}
            </label>
            <select
              id="language"
              name="language"
              defaultValue={language}
              className="w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink"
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
        <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{t("privacyTitle")}</h2>
        <ul className="space-y-3">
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
                    <div className="pt-3">
                      <p className="mb-2 text-sm text-muted">{t("withdrawConfirm")}</p>
                      <div className="flex items-center gap-2">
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
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setConfirmWithdraw(p)}
                        className="text-sm text-muted underline-offset-2 hover:text-ink hover:underline"
                      >
                        {t("withdraw")}
                      </button>
                    </div>
                  )
                ) : (
                  <form action={setConsentAction} className="pt-2">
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

      {/* Retest reminders — a Pro feature, opt-in and also gated on email consent */}
      <section data-testid="reminder-settings">
        <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{tr("title")}</h2>
        <p className="mb-4 text-sm text-muted">{tr("body")}</p>
        {!retestEntitled ? (
          <div data-testid="reminder-locked">
            <UpgradePrompt
              heading={g("remindersHeading")}
              body={g("remindersBody")}
              ctaLabel={g("cta")}
              compact
            />
          </div>
        ) : consents.email ? (
          <form action={setReminderPreferenceAction} className="flex items-center gap-3">
            <input type="hidden" name="enabled" value={reminderEnabled ? "false" : "true"} />
            <span className="text-sm text-ink">{tr("toggleLabel")}</span>
            <button
              type="submit"
              role="switch"
              aria-checked={reminderEnabled}
              className={`inline-flex h-6 w-11 items-center rounded-full transition ${
                reminderEnabled ? "bg-brand" : "bg-hairline"
              }`}
            >
              <span
                className={`inline-block size-5 rounded-full bg-surface transition ${
                  reminderEnabled ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
            <span className={reminderEnabled ? "text-sm text-status-good" : "text-sm text-muted"}>
              {reminderEnabled ? t("granted") : t("notGranted")}
            </span>
          </form>
        ) : (
          <p className="text-sm text-status-warn">{tr("needsEmailConsent")}</p>
        )}
      </section>

      {/* Results assistant — optional, opt-in ai_chat consent */}
      <section data-testid="assistant-settings">
        <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{ta("title")}</h2>
        <p className="mb-4 text-sm text-muted">{ta("body")}</p>
        <form action={setAiChatConsentAction} className="flex items-center gap-3">
          <input type="hidden" name="granted" value={aiChatEnabled ? "false" : "true"} />
          <span className="text-sm text-ink">{ta("toggleLabel")}</span>
          <button
            type="submit"
            role="switch"
            aria-checked={aiChatEnabled}
            className={`inline-flex h-6 w-11 items-center rounded-full transition ${
              aiChatEnabled ? "bg-brand" : "bg-hairline"
            }`}
          >
            <span
              className={`inline-block size-5 rounded-full bg-surface transition ${
                aiChatEnabled ? "translate-x-5" : "translate-x-1"
              }`}
            />
          </button>
          <span className={aiChatEnabled ? "text-sm text-status-good" : "text-sm text-muted"}>
            {aiChatEnabled ? ta("on") : ta("off")}
          </span>
        </form>
      </section>

      {/* Delete account — the one place red is a UI action, not a health flag */}
      <section>
        <div className="rounded-lg border border-status-critical/40 bg-status-critical/5 p-5">
          <h2 className="mb-2 font-serif text-xl font-semibold text-status-critical">
            {t("deleteTitle")}
          </h2>
          <p className="mb-4 text-sm text-ink">{t("deleteWarning")}</p>
          <form action={deleteAction} className="space-y-3">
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
