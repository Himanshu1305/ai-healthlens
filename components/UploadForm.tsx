"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Check, TriangleAlert, FileUp, Camera } from "lucide-react";
import { useTranslations } from "next-intl";
import { validateUpload } from "@/lib/upload/validation";
import {
  decideAttestation,
  validateAttestation,
} from "@/lib/consent/third-party";

export interface UploadMember {
  id: string;
  label: string;
  isMinor: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

type ErrKind = "type" | "size" | "heic" | "upload" | "limit" | null;

export function UploadForm({ members = [] }: { members?: UploadMember[] }) {
  const t = useTranslations("upload");
  const router = useRouter();
  const [tab, setTab] = useState<"file" | "camera">("file");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<ErrKind>(null);
  const [errDetail, setErrDetail] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Whose report is this? (Phase 5.1 — the attestation shows only for someone
  // other than the account holder.)
  const [forWhom, setForWhom] = useState<string>("self");
  const [permission, setPermission] = useState(false);
  const [minorGuardian, setMinorGuardian] = useState(false);
  const [signature, setSignature] = useState("");

  const selectedMember = members.find((m) => m.id === forWhom);
  const isForSelf = forWhom === "self" || !selectedMember;
  const req = decideAttestation({
    isForSelf,
    memberIsMinor: selectedMember?.isMinor ?? false,
  });
  const attestationOk = validateAttestation(
    {
      permissionGranted: permission,
      minorGuardianConfirmed: minorGuardian,
      signature,
    },
    req,
  );

  async function onSelect(selected: File | null) {
    setErr(null);
    setErrDetail("");
    setFile(null);
    if (!selected) return;

    const v = validateUpload({
      type: selected.type,
      size: selected.size,
      name: selected.name,
    });
    if (!v.ok) {
      if (v.reason === "size") setErrDetail(formatBytes(selected.size));
      setErr(v.reason === "missing" ? "type" : v.reason);
      return;
    }
    setFile(selected);
  }

  async function onSubmit() {
    if (!file || submitting) return;
    if (req.required && !attestationOk) return; // guard (button is also disabled)
    setSubmitting(true);
    setErr(null);
    try {
      const body = new FormData();
      body.append("file", file);
      if (!isForSelf && selectedMember) {
        body.append("memberId", selectedMember.id);
        body.append("permissionGranted", permission ? "true" : "false");
        body.append("minorGuardian", minorGuardian ? "true" : "false");
        body.append("signature", signature.trim());
      }
      const res = await fetch("/api/reports", { method: "POST", body });
      if (res.status === 402) {
        setErr("limit");
        setSubmitting(false);
        return;
      }
      if (!res.ok) {
        setErr("upload");
        setSubmitting(false);
        return;
      }
      const { reportId } = await res.json();
      router.push(`/results/${reportId}?processing=true`);
    } catch {
      setErr("upload");
      setSubmitting(false);
    }
  }

  const errorMessage =
    err === "type"
      ? t("errorType")
      : err === "size"
        ? t("errorSize", { size: errDetail })
        : err === "heic"
          ? t("errorHeic")
          : err === "upload"
            ? t("errorUpload")
            : err === "limit"
              ? t("errorLimit")
              : "";

  const submitDisabled =
    !file || submitting || (req.required && !attestationOk);

  return (
    <div data-testid="upload-form">
      {/* Whose report? Only shown when the account holder has family members. */}
      {members.length > 0 && (
        <div className="mb-4" data-testid="who-selector">
          <label
            htmlFor="upload-forwhom"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            {t("whoseReport")}
          </label>
          <select
            id="upload-forwhom"
            value={forWhom}
            onChange={(e) => {
              setForWhom(e.target.value);
              // Reset the attestation whenever the person changes — never carry a
              // prior tick over to a different person.
              setPermission(false);
              setMinorGuardian(false);
              setSignature("");
            }}
            className="min-h-11 w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink"
          >
            <option value="self">{t("forSelf")}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-4 flex gap-2 rounded-lg border border-hairline bg-surface p-1">
        <button
          type="button"
          onClick={() => setTab("file")}
          className={
            "flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium " +
            (tab === "file" ? "bg-brand text-brand-foreground" : "text-muted")
          }
        >
          <FileUp className="size-4" aria-hidden />
          {t("tabFile")}
        </button>
        <button
          type="button"
          onClick={() => setTab("camera")}
          className={
            "flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium " +
            (tab === "camera" ? "bg-brand text-brand-foreground" : "text-muted")
          }
        >
          <Camera className="size-4" aria-hidden />
          {t("tabCamera")}
        </button>
      </div>

      <div className="mb-3">
        {tab === "file" ? (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void onSelect(e.dataTransfer.files?.[0] ?? null);
            }}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-hairline bg-surface px-6 py-12 text-center text-muted hover:border-brand/50"
          >
            <FileUp className="size-8 text-brand" aria-hidden />
            <span>{t("dropzone")}</span>
            <span className="text-sm text-brand underline">{t("chooseFile")}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => cameraInput.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-hairline bg-surface px-6 py-12 text-center text-muted hover:border-brand/50"
          >
            <Camera className="size-8 text-brand" aria-hidden />
            <span>{t("cameraLabel")}</span>
          </button>
        )}

        <input
          ref={fileInput}
          data-testid="file-input"
          type="file"
          accept=".pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void onSelect(e.target.files?.[0] ?? null)}
        />
        <input
          ref={cameraInput}
          data-testid="camera-input"
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => void onSelect(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="mb-6 space-y-4">
        {/* Trust microcopy — right at the moment of hesitation */}
        <p
          data-testid="upload-trust"
          className="flex items-center gap-2 text-sm text-muted"
        >
          <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden />
          {t("trust")}
        </p>

        {/* Selected / error feedback */}
        {file && !err && (
          <p
            data-testid="file-selected"
            className="flex items-center gap-2 text-sm font-medium text-status-good"
          >
            <Check className="size-4 shrink-0" aria-hidden />
            {t("selected")}: {file.name} ({formatBytes(file.size)})
          </p>
        )}
        {err && (
          <p
            data-testid="upload-error"
            className="flex items-center gap-2 text-sm text-status-warn"
          >
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {errorMessage}
            {err === "upload" && (
              <button type="button" onClick={onSubmit} className="underline">
                {t("retry")}
              </button>
            )}
            {err === "limit" && (
              <a href="/pricing" className="underline">
                {t("seePlans")}
              </a>
            )}
          </p>
        )}
      </div>

      {/* Third-party attestation — shown only for someone other than the account
          holder. Two SEPARATE checkboxes, NEITHER pre-ticked, plus a typed-name
          signature. Copy is plain (S1–S8); the attestation exists to make the
          person pause and think (T6). */}
      {req.required && (
        <div
          data-testid="attestation"
          className="mb-6 space-y-3 rounded-lg border border-status-warn/30 bg-status-warn/5 p-4"
        >
          <p className="font-medium text-ink">{t("attestTitle")}</p>

          <label className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              data-testid="attest-permission"
              checked={permission}
              onChange={(e) => setPermission(e.target.checked)}
              className="size-5 shrink-0 translate-y-0.5"
            />
            <span className="text-sm text-ink">{t("attestPermission")}</span>
          </label>

          {req.showMinorCheckbox && (
            <label className="flex min-h-11 items-start gap-3">
              <input
                type="checkbox"
                data-testid="attest-minor"
                checked={minorGuardian}
                onChange={(e) => setMinorGuardian(e.target.checked)}
                className="size-5 shrink-0 translate-y-0.5"
              />
              <span className="text-sm text-ink">{t("attestMinor")}</span>
            </label>
          )}

          <div>
            <label
              htmlFor="attest-signature"
              className="mb-1 block text-sm font-medium text-ink"
            >
              {t("attestSignatureLabel")}
            </label>
            <input
              id="attest-signature"
              type="text"
              data-testid="attest-signature"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder={t("attestSignaturePlaceholder")}
              autoComplete="off"
              className="min-h-11 w-full rounded-md border border-hairline bg-surface px-3 py-2 text-ink"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        data-testid="upload-submit"
        onClick={onSubmit}
        disabled={submitDisabled}
        aria-disabled={submitDisabled}
        className="w-full rounded-md bg-brand px-5 py-3 text-base font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </div>
  );
}
