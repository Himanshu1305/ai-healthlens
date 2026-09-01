"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  updateProfileAction,
  deleteAccountAction,
  type ProfileState,
  type DeleteState,
} from "@/app/(app)/settings/actions";
import { countryOptions } from "@/lib/countries";
import { FamilyManager, type Member } from "@/components/FamilyManager";

// FIXES5 Phase 2 — Profile owns IDENTITY (name, country, plan, family, delete
// account). The report list + report deletion MOVED to the Dashboard, where
// reports (a "doing" object) live. Profile no longer renders or deletes reports.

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
  const [deleteAcctState, deleteAcctAction, deleteAcctPending] = useActionState<DeleteState, FormData>(
    deleteAccountAction,
    {},
  );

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
