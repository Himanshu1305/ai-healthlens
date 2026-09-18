"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  setConsentAction,
  setReminderPreferenceAction,
  setAiChatConsentAction,
  setEducationalEmailPreferenceAction,
} from "@/app/(app)/settings/actions";
import { setNewsletterPreferenceAction } from "@/app/(app)/profile/actions";
import type { ConsentPurpose } from "@/lib/consent/write";
import { UpgradePrompt } from "@/components/UpgradePrompt";

const PURPOSES: ConsentPurpose[] = ["analysis", "longitudinal_storage", "email"];

/**
 * Settings — preferences and consent ONLY (Phase 2). Your name, country, plan,
 * reports and account deletion live on Profile ("you and your data"); Settings
 * owns the privacy consents, the retest-reminder and results-assistant toggles,
 * the newsletter preference, and invoices (rendered by the page). Nothing here
 * overlaps Profile — that was Finding A.
 */
export function SettingsSections({
  consents,
  reminderEnabled = false,
  aiChatEnabled = false,
  retestEntitled = true,
  newsletter = false,
  educationalEmails = true,
}: {
  consents: Record<ConsentPurpose, boolean>;
  reminderEnabled?: boolean;
  aiChatEnabled?: boolean;
  retestEntitled?: boolean;
  newsletter?: boolean;
  /** NIGHT6 Task 10 — notification_email_educational (default ON). */
  educationalEmails?: boolean;
}) {
  const t = useTranslations("settings");
  const tr = useTranslations("settingsReminders");
  const ta = useTranslations("settingsAssistant");
  const g = useTranslations("gating");
  const [confirmWithdraw, setConfirmWithdraw] = useState<ConsentPurpose | null>(null);

  return (
    <div className="space-y-10">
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

      {/* Newsletter — opt-in only, NEVER pre-ticked. A communication preference
          (Phase 2 moved it here from Profile — Settings owns preferences). */}
      <section data-testid="newsletter-settings">
        <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{t("newsletterTitle")}</h2>
        <p className="mb-4 text-sm text-muted">{t("newsletterBody")}</p>
        <form action={setNewsletterPreferenceAction} className="flex items-center gap-3">
          <input type="hidden" name="enabled" value={newsletter ? "false" : "true"} />
          <span className="text-sm text-ink">{t("newsletterToggle")}</span>
          <button
            type="submit"
            role="switch"
            aria-checked={newsletter}
            data-testid="newsletter-toggle"
            className={`inline-flex h-6 w-11 items-center rounded-full transition ${
              newsletter ? "bg-brand" : "bg-hairline"
            }`}
          >
            <span
              className={`inline-block size-5 rounded-full bg-surface transition ${
                newsletter ? "translate-x-5" : "translate-x-1"
              }`}
            />
          </button>
          <span className={newsletter ? "text-sm text-status-good" : "text-sm text-muted"}>
            {newsletter ? t("newsletterOn") : t("newsletterOff")}
          </span>
        </form>
      </section>

      {/* NIGHT6 Task 10 — Notifications. The educational-email preference (default
          ON; a communication preference, not health-data consent). Stored
          server-side on the profile via a server action. */}
      <section data-testid="notification-settings">
        <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{t("notificationsTitle")}</h2>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{t("notificationsEmailUpdates")}</p>
        <form action={setEducationalEmailPreferenceAction} className="flex items-start gap-3">
          <input type="hidden" name="enabled" value={educationalEmails ? "false" : "true"} />
          <button
            type="submit"
            role="switch"
            aria-checked={educationalEmails}
            aria-label={t("educationalEmailsToggle")}
            data-testid="educational-emails-toggle"
            className={`inline-flex h-6 w-11 shrink-0 translate-y-0.5 items-center rounded-full transition ${
              educationalEmails ? "bg-brand" : "bg-hairline"
            }`}
          >
            <span
              className={`inline-block size-5 rounded-full bg-surface transition ${
                educationalEmails ? "translate-x-5" : "translate-x-1"
              }`}
            />
          </button>
          <span className="text-sm">
            <span className="font-medium text-ink">{t("educationalEmailsToggle")}</span>{" "}
            <span className={educationalEmails ? "text-status-good" : "text-muted"} data-testid="educational-emails-state">
              {educationalEmails ? t("newsletterOn") : t("newsletterOff")}
            </span>
            <span className="block text-muted">{t("educationalEmailsBody")}</span>
          </span>
        </form>
      </section>
    </div>
  );
}
