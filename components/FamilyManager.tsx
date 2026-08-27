"use client";

import { useActionState, useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { CONDITION_ALLOWLIST, conditionLabel } from "@/lib/conditions";
import { isMinor, canAddFamilyMember } from "@/lib/family/logic";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import {
  addMemberAction,
  deleteMemberAction,
  type FamilyState,
} from "@/app/(app)/family/actions";

export interface Member {
  id: string;
  label: string;
  year_of_birth: number | null;
  sex: string | null;
  known_conditions: string[];
}

/** A read-only list of members — used on the free/downgrade path (data preserved). */
function MemberList({
  members,
  t,
  readOnly,
  confirmId,
  setConfirmId,
}: {
  members: Member[];
  t: ReturnType<typeof useTranslations>;
  readOnly: boolean;
  confirmId: string | null;
  setConfirmId: (id: string | null) => void;
}) {
  return (
    <ul className="mb-8 space-y-2" data-testid="family-list">
      {members.map((m) => (
        <li
          key={m.id}
          className="flex items-center justify-between rounded-lg border border-hairline bg-surface p-4"
        >
          <span>
            <span className="block font-medium text-ink">{m.label}</span>
            {m.year_of_birth && (
              <span className="text-sm text-muted tabular-nums">
                {t("yearShort", { year: m.year_of_birth })}
              </span>
            )}
          </span>
          {readOnly ? null : confirmId === m.id ? (
            <span className="flex items-center gap-2">
              <form action={deleteMemberAction}>
                <input type="hidden" name="id" value={m.id} />
                <button className="rounded-md bg-status-critical px-3 py-1.5 text-xs font-medium text-white">
                  {t("confirmYes")}
                </button>
              </form>
              <button
                type="button"
                onClick={() => setConfirmId(null)}
                className="text-xs text-muted hover:text-ink"
              >
                {t("confirmNo")}
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmId(m.id)}
              className="text-sm text-muted hover:text-ink"
            >
              {t("remove")}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function FamilyManager({
  members,
  currentYear,
  entitled = true,
  maxMembers = 4,
}: {
  members: Member[];
  currentYear: number;
  entitled?: boolean;
  maxMembers?: number;
}) {
  const t = useTranslations("family");
  const g = useTranslations("gating");
  const [state, action] = useActionState<FamilyState, FormData>(addMemberAction, {});
  const [year, setYear] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (state.ok) setYear("");
  }, [state.ok]);

  const minor = year !== "" && isMinor(Number(year), currentYear);
  const atCap = !canAddFamilyMember(members.length, maxMembers);

  // Free / downgrade path: NEVER destroy existing data. Show any saved members
  // read-only, then a calm unlock prompt. No add form, no remove.
  if (!entitled) {
    return (
      <div data-testid="family-gated">
        {members.length > 0 && (
          <>
            <p className="mb-3 text-sm text-muted" data-testid="family-readonly-note">
              {t("readOnlyNote")}
            </p>
            <MemberList
              members={members}
              t={t}
              readOnly
              confirmId={null}
              setConfirmId={() => {}}
            />
          </>
        )}
        <UpgradePrompt
          heading={g("familyHeading")}
          body={g("familyBody")}
          benefits={[g("benefitFamily")]}
          ctaLabel={g("cta")}
        />
      </div>
    );
  }

  return (
    <div>
      {members.length === 0 ? (
        <p className="mb-8 text-muted">{t("emptyBody")}</p>
      ) : (
        <ul className="mb-8 space-y-2" data-testid="family-list">
          {members.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between rounded-lg border border-hairline bg-surface p-4"
            >
              <span>
                <span className="block font-medium text-ink">{m.label}</span>
                {m.year_of_birth && (
                  <span className="text-sm text-muted tabular-nums">
                    {t("yearShort", { year: m.year_of_birth })}
                  </span>
                )}
              </span>
              {confirmId === m.id ? (
                <span className="flex items-center gap-2">
                  <form action={deleteMemberAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <button className="rounded-md bg-status-critical px-3 py-1.5 text-xs font-medium text-white">
                      {t("confirmYes")}
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className="text-xs text-muted hover:text-ink"
                  >
                    {t("confirmNo")}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(m.id)}
                  className="text-sm text-muted hover:text-ink"
                >
                  {t("remove")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* At the 4-member cap: a clear, calm message instead of the add form. */}
      {atCap ? (
        <p
          data-testid="family-cap-note"
          className="rounded-lg border border-hairline bg-surface p-5 text-sm text-muted"
        >
          {t("capNote", { max: maxMembers })}
        </p>
      ) : (
      <form action={action} className="space-y-4 rounded-lg border border-hairline bg-surface p-5">
        <h2 className="font-serif text-lg font-semibold text-ink">{t("addTitle")}</h2>
        {state.error === "cap" && (
          <p className="text-sm text-status-warn" data-testid="family-cap-error">
            {t("capError", { max: maxMembers })}
          </p>
        )}

        <div>
          <label htmlFor="fm-label" className="mb-1 block text-sm font-medium text-ink">
            {t("labelField")}
          </label>
          <div className="space-y-1">
            <input
              id="fm-label"
              name="label"
              required
              placeholder={t("labelPlaceholder")}
              className="w-full rounded-md border border-hairline px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-brand"
            />
            {state.error === "label" && (
              <p className="text-sm text-status-warn">{t("labelError")}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="fm-yob" className="mb-1 block text-sm font-medium text-ink">
              {t("yobField")}
            </label>
            <input
              id="fm-yob"
              name="yearOfBirth"
              type="number"
              inputMode="numeric"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder={t("yobPlaceholder")}
              className="w-full rounded-md border border-hairline px-3 py-2 text-ink tabular-nums outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <div>
            <label htmlFor="fm-sex" className="mb-1 block text-sm font-medium text-ink">
              {t("sexField")}
            </label>
            <select
              id="fm-sex"
              name="sex"
              className="w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-brand"
            >
              <option value="male">{t("sexMale")}</option>
              <option value="female">{t("sexFemale")}</option>
              <option value="other">{t("sexOther")}</option>
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">{t("conditionsField")}</legend>
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {CONDITION_ALLOWLIST.map((c) => (
              <label key={c} className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="conditions" value={c} className="size-4 accent-[var(--brand)]" />
                {conditionLabel(c)}
              </label>
            ))}
          </div>
        </fieldset>

        {minor && (
          <label className="flex items-start gap-2 rounded-md border border-status-warn/30 bg-status-warn/5 p-3 text-sm text-ink">
            <input type="checkbox" name="minorConsent" data-testid="minor-consent" className="size-4 translate-y-0.5 accent-[var(--brand)]" />
            <span>{t("minorConsent")}</span>
          </label>
        )}
        {state.error === "minor_consent" && (
          <p className="flex items-center gap-2 text-sm text-status-warn">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {t("minorConsentError")}
          </p>
        )}

        <button
          type="submit"
          className="rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("add")}
        </button>
      </form>
      )}
    </div>
  );
}
