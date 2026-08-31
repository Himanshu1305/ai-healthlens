"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Trash2, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  updateProfileAction,
  deleteAccountAction,
  type ProfileState,
  type DeleteState,
} from "@/app/(app)/settings/actions";
import {
  deleteReportAction,
  type DeleteReportState,
} from "@/app/(app)/profile/actions";
import { countryOptions } from "@/lib/countries";
import { FamilyManager, type Member } from "@/components/FamilyManager";

export interface ProfileReport {
  id: string;
  /** The fully LABELLED date line ("Tested 24 Oct 2024" / "Uploaded 29 Aug
   *  2026") — never a bare date (Phase 3.1). Built server-side. */
  dateLine: string;
  labName: string | null;
  status: string;
  /** The extracted patient name, decrypted, or null (Phase 3.3). Shown where a
   *  name exists; a null renders nothing — never a placeholder. */
  patientName?: string | null;
  /** The family member the report is for, when it belongs to someone else. */
  memberLabel?: string | null;
}

const PAID_PLANS = new Set(["pro", "unlimited", "admin"]);

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ProfileSections({
  displayName,
  country = "",
  language,
  email,
  plan,
  subscriptionStatus,
  renewalDate,
  reports,
  members,
  familyEntitled,
  maxFamilyMembers,
  currentYear,
}: {
  displayName: string;
  country?: string;
  language: string;
  email: string;
  plan: string;
  subscriptionStatus: string | null;
  renewalDate: string | null;
  reports: ProfileReport[];
  members: Member[];
  familyEntitled: boolean;
  maxFamilyMembers: number;
  currentYear: number;
}) {
  const t = useTranslations("profile");
  const ts = useTranslations("settings");
  const [profileState, profileAction, profilePending] = useActionState<ProfileState, FormData>(
    updateProfileAction,
    {},
  );
  const [deleteReportState, deleteReportFormAction] = useActionState<DeleteReportState, FormData>(
    deleteReportAction,
    {},
  );
  const [deleteAcctState, deleteAcctAction, deleteAcctPending] = useActionState<DeleteState, FormData>(
    deleteAccountAction,
    {},
  );
  const [confirmingReport, setConfirmingReport] = useState<string | null>(null);
  // Deletion attestation state (only used for a family member's report).
  const [delPermission, setDelPermission] = useState(false);
  const [delSignature, setDelSignature] = useState("");
  const startConfirm = (id: string) => {
    setConfirmingReport(id);
    setDelPermission(false);
    setDelSignature("");
  };

  const isPaid = PAID_PLANS.has(plan);
  const renewal = formatDate(renewalDate);

  return (
    <div className="space-y-10">
      {/* Your details — name + country (the same fields Settings edits). */}
      <section>
        <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{t("detailsTitle")}</h2>
        <form action={profileAction} className="space-y-4">
          <input type="hidden" name="language" value={language} />
          <div>
            <label htmlFor="profile_name" className="mb-1 block text-sm font-medium text-ink">
              {t("name")}
            </label>
            <input
              id="profile_name"
              name="display_name"
              defaultValue={displayName}
              required
              className="w-full rounded-md border border-hairline px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-brand"
            />
            {profileState.error === "name" && (
              <p className="pt-1 text-sm text-status-warn">{ts("nameError")}</p>
            )}
          </div>
          <div>
            <label htmlFor="profile_country" className="mb-1 block text-sm font-medium text-ink">
              {t("country")}
            </label>
            <select
              id="profile_country"
              name="country"
              defaultValue={country}
              data-testid="profile-country"
              className="w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink"
            >
              <option value="">{ts("countryPlaceholder")}</option>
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
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={profilePending}
              className="rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:opacity-50"
            >
              {t("save")}
            </button>
            {profileState.ok && <span className="text-sm text-status-good">{ts("saved")}</span>}
          </div>
        </form>
      </section>

      {/* Your plan — read-only, with the renewal date when subscribed. */}
      <section data-testid="profile-plan">
        <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{t("planTitle")}</h2>
        <div className="rounded-lg border border-hairline bg-surface p-4">
          <p className="font-medium text-ink" data-testid="profile-plan-name">
            {t(`plan_${isPaid ? "paid" : "free"}` as "plan_free", { plan })}
          </p>
          {isPaid && renewal && subscriptionStatus !== "canceled" && (
            <p className="pt-1 text-sm text-muted" data-testid="profile-renewal">
              {t("renewsOn", { date: renewal })}
            </p>
          )}
          {isPaid && renewal && subscriptionStatus === "canceled" && (
            <p className="pt-1 text-sm text-muted">{t("accessUntil", { date: renewal })}</p>
          )}
          {isPaid ? (
            <Link
              href="/settings/billing"
              data-testid="manage-subscription"
              className="pt-2 inline-flex text-sm font-medium text-brand hover:underline"
            >
              {t("manageSubscription")} →
            </Link>
          ) : (
            <Link href="/pricing" className="pt-2 inline-flex text-sm font-medium text-brand hover:underline">
              {t("seePlans")} →
            </Link>
          )}
        </div>
      </section>

      {/* Your reports — the count, then delete individually with a confirmation
          step. The count is Finding A's "number of reports uploaded". */}
      <section data-testid="profile-reports">
        <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{t("reportsTitle")}</h2>
        <p className="mb-1 text-sm font-medium text-ink" data-testid="profile-report-count">
          {t("reportsCount", { count: reports.length })}
        </p>
        <p className="mb-4 text-sm text-muted">{t("reportsBody")}</p>
        {reports.length === 0 ? (
          <p className="text-sm text-muted" data-testid="profile-no-reports">
            {t("reportsEmpty")}
          </p>
        ) : (
          <ul className="space-y-3">
            {reports.map((r) => (
              <li
                key={r.id}
                data-testid="profile-report-row"
                className="rounded-lg border border-hairline bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    {/* Whose report (Phase 3.3) — shown only where a name exists. */}
                    {r.patientName && (
                      <p className="truncate font-medium text-ink" data-testid="profile-report-name">
                        {r.patientName}
                      </p>
                    )}
                    {/* Always a labelled date, never bare (Phase 3.1). */}
                    <p
                      className={r.patientName ? "text-sm text-muted" : "font-medium text-ink"}
                      data-testid="profile-report-date"
                    >
                      {r.dateLine}
                    </p>
                    <p className="text-sm text-muted">{r.labName || t("labUnknown")}</p>
                  </div>
                  {confirmingReport !== r.id && (
                    <button
                      type="button"
                      onClick={() => startConfirm(r.id)}
                      data-testid="delete-report-start"
                      className="inline-flex items-center gap-1.5 text-sm text-status-warn hover:underline"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      {t("deleteReport")}
                    </button>
                  )}
                </div>
                {confirmingReport === r.id && (
                  <div className="pt-3" data-testid="delete-report-confirm">
                    <p className="mb-2 flex items-center gap-2 text-sm text-ink">
                      <TriangleAlert className="size-4 shrink-0 text-status-warn" aria-hidden />
                      {r.memberLabel
                        ? t("deleteReportConfirmMember", { name: r.memberLabel })
                        : t("deleteReportConfirm")}
                    </p>
                    {/* A family member's report → authority attestation (Phase 6.2):
                        one checkbox (not pre-ticked) + a typed signature. */}
                    {r.memberLabel && (
                      <div className="mb-3 space-y-2" data-testid="delete-attestation">
                        <label className="flex min-h-11 items-start gap-2">
                          <input
                            type="checkbox"
                            data-testid="delete-attest-permission"
                            checked={delPermission}
                            onChange={(e) => setDelPermission(e.target.checked)}
                            className="size-5 shrink-0 translate-y-0.5"
                          />
                          <span className="text-sm text-ink">
                            {t("deleteAttestPermission")}
                          </span>
                        </label>
                        <input
                          type="text"
                          data-testid="delete-attest-signature"
                          value={delSignature}
                          onChange={(e) => setDelSignature(e.target.value)}
                          placeholder={t("deleteAttestSignaturePlaceholder")}
                          autoComplete="off"
                          className="min-h-11 w-full rounded-md border border-hairline bg-surface px-3 py-2 text-sm text-ink"
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <form action={deleteReportFormAction}>
                        <input type="hidden" name="reportId" value={r.id} />
                        <input type="hidden" name="confirm" value="true" />
                        {r.memberLabel && (
                          <>
                            <input
                              type="hidden"
                              name="permissionGranted"
                              value={delPermission ? "true" : "false"}
                            />
                            <input type="hidden" name="signature" value={delSignature} />
                          </>
                        )}
                        <button
                          type="submit"
                          data-testid="delete-report-confirm-button"
                          disabled={!!r.memberLabel && !(delPermission && delSignature.trim())}
                          className="rounded-md bg-status-warn px-3 py-1.5 text-xs font-medium text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {t("deleteReportYes")}
                        </button>
                      </form>
                      <button
                        type="button"
                        onClick={() => setConfirmingReport(null)}
                        className="text-xs text-muted hover:text-ink"
                      >
                        {ts("cancel")}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {deleteReportState.error && deleteReportState.error !== "confirm" && (
          <p className="pt-2 text-sm text-status-warn">{t("deleteReportError")}</p>
        )}
      </section>

      {/* Family members — who they are, add and remove (Phase 2). Rendered only
          when the user is entitled to family (paid); a free/unentitled user sees
          no family section at all, not an empty one. The same FamilyManager +
          server actions the /family page uses — one implementation. */}
      {familyEntitled && (
        <section data-testid="profile-family">
          <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{t("familyTitle")}</h2>
          <p className="mb-4 text-sm text-muted">{t("familyBody")}</p>
          <FamilyManager
            members={members}
            currentYear={currentYear}
            entitled={familyEntitled}
            maxMembers={maxFamilyMembers}
          />
        </section>
      )}

      {/* Delete account — the existing action, surfaced here (not reimplemented).
          The one place red is a UI action, not a health flag. */}
      <section>
        <div className="rounded-lg border border-status-critical/40 bg-status-critical/5 p-5">
          <h2 className="mb-2 font-serif text-xl font-semibold text-status-critical">
            {ts("deleteTitle")}
          </h2>
          <p className="mb-4 text-sm text-ink">{ts("deleteWarning")}</p>
          <form action={deleteAcctAction} className="space-y-3">
            <input
              name="confirm"
              placeholder={ts("deletePrompt")}
              data-testid="delete-account-input"
              className="w-full rounded-md border border-hairline px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-status-critical"
            />
            {deleteAcctState.error && (
              <p className="text-sm text-status-critical">{ts("deleteError")}</p>
            )}
            <button
              type="submit"
              disabled={deleteAcctPending}
              className="rounded-md bg-status-critical px-5 py-2.5 text-sm font-medium text-white hover:opacity-95 disabled:opacity-50"
            >
              {ts("deleteButton")}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
