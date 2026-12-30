"use client";

import { useActionState, useState } from "react";
import { Trash2, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  deleteReportAction,
  type DeleteReportState,
} from "@/app/(app)/dashboard/actions";

/**
 * components/DeleteReportControl.tsx — per-report deletion on the Dashboard
 * (FIXES5 Phase 2). Reports live on the Dashboard, so their deletion does too.
 * A confirmation step; for a family member's report, the same authority
 * attestation as upload (one checkbox, not pre-ticked, + a typed signature). This
 * is the ONLY report-deletion UI — Profile no longer has one.
 *
 * It sits as a SIBLING of the report-card link (never nested inside it), so a
 * click here never navigates to the report.
 */
export type DeleteLabels = {
  deleteReport: string;
  deleteReportConfirm: string;
  /** Contains "{name}". */
  deleteReportConfirmMember: string;
  deleteAttestPermission: string;
  deleteAttestSignaturePlaceholder: string;
  deleteReportYes: string;
  deleteReportError: string;
  cancel: string;
};

export function DeleteReportControl({
  reportId,
  memberLabel,
  labels,
}: {
  reportId: string;
  memberLabel?: string | null;
  /** 30 Dec 2026 — the dashboard passes these in the reader's language. */
  labels?: DeleteLabels;
}) {
  const tp = useTranslations("profile");
  const tsp = useTranslations("settings");
  const t = (k: Exclude<keyof DeleteLabels, "deleteReportConfirmMember" | "cancel">) => labels?.[k] ?? tp(k);
  const ts = (k: "cancel") => labels?.cancel ?? tsp(k);
  const [state, formAction] = useActionState<DeleteReportState, FormData>(deleteReportAction, {});
  const [confirming, setConfirming] = useState(false);
  const [permission, setPermission] = useState(false);
  const [signature, setSignature] = useState("");

  return (
    <div className="border-t border-hairline px-card py-2" data-testid="report-delete">
      {!confirming ? (
        <button
          type="button"
          onClick={() => {
            setConfirming(true);
            setPermission(false);
            setSignature("");
          }}
          data-testid="delete-report-start"
          className="inline-flex items-center gap-1.5 text-sm text-status-warn hover:underline"
        >
          <Trash2 className="size-4" aria-hidden />
          {t("deleteReport")}
        </button>
      ) : (
        <div data-testid="delete-report-confirm">
          <p className="mb-2 flex items-center gap-2 text-sm text-ink">
            <TriangleAlert className="size-4 shrink-0 text-status-warn" aria-hidden />
            {memberLabel
              ? labels
                ? labels.deleteReportConfirmMember.replace("{name}", memberLabel)
                : tp("deleteReportConfirmMember", { name: memberLabel })
              : t("deleteReportConfirm")}
          </p>
          {memberLabel && (
            <div className="mb-3 space-y-2" data-testid="delete-attestation">
              <label className="flex min-h-11 items-start gap-2">
                <input
                  type="checkbox"
                  data-testid="delete-attest-permission"
                  checked={permission}
                  onChange={(e) => setPermission(e.target.checked)}
                  className="size-5 shrink-0 translate-y-0.5"
                />
                <span className="text-sm text-ink">{t("deleteAttestPermission")}</span>
              </label>
              <input
                type="text"
                data-testid="delete-attest-signature"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder={t("deleteAttestSignaturePlaceholder")}
                autoComplete="off"
                className="min-h-11 w-full rounded-md border border-hairline bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
          )}
          <div className="flex items-center gap-2">
            <form action={formAction}>
              <input type="hidden" name="reportId" value={reportId} />
              <input type="hidden" name="confirm" value="true" />
              {memberLabel && (
                <>
                  <input type="hidden" name="permissionGranted" value={permission ? "true" : "false"} />
                  <input type="hidden" name="signature" value={signature} />
                </>
              )}
              <button
                type="submit"
                data-testid="delete-report-confirm-button"
                disabled={!!memberLabel && !(permission && signature.trim())}
                className="rounded-md bg-status-warn px-3 py-1.5 text-xs font-medium text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("deleteReportYes")}
              </button>
            </form>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="text-xs text-muted hover:text-ink"
            >
              {ts("cancel")}
            </button>
          </div>
          {state.error && state.error !== "confirm" && (
            <p className="pt-2 text-sm text-status-warn">{t("deleteReportError")}</p>
          )}
        </div>
      )}
    </div>
  );
}
