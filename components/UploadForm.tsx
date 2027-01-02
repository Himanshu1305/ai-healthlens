"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Check,
  TriangleAlert,
  FileUp,
  Camera,
  Plus,
  X,
  ChevronUp,
  ChevronDown,
  FileText,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { validateUpload, MAX_PAGES } from "@/lib/upload/validation";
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

type ErrKind = "type" | "size" | "heic" | "upload" | "limit" | "too_many" | "busy" | null;

export function UploadForm({
  members = [],
  documents = false,
  signedIn = true,
}: {
  members?: UploadMember[];
  /** Guests see a consent tick-box (checked again on the server). */
  signedIn?: boolean;
  /** Other medical documents can be explained (server-detected). */
  documents?: boolean;
}) {
  const t = useTranslations("upload");
  const d = useTranslations("documents");
  const router = useRouter();
  const [tab, setTab] = useState<"file" | "camera">("file");
  // A report is a set of ORDERED pages: one PDF, one photo, or several photos.
  const [pages, setPages] = useState<File[]>([]);
  const [err, setErr] = useState<ErrKind>(null);
  const [errDetail, setErrDetail] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Whose report is this? (Phase 5.1 — the attestation shows only for someone
  // other than the account holder.)
  const [forWhom, setForWhom] = useState<string>("self");
  const [permission, setPermission] = useState(false);
  const [guestConsent, setGuestConsent] = useState(false);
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

  // Thumbnail preview URLs for image pages (revoked on change/unmount).
  const previewUrls = useMemo(
    () => pages.map((p) => (p.type.startsWith("image/") ? URL.createObjectURL(p) : "")),
    [pages],
  );
  useEffect(
    () => () => previewUrls.forEach((u) => u && URL.revokeObjectURL(u)),
    [previewUrls],
  );

  const isPdf = pages.length === 1 && pages[0].type === "application/pdf";
  // Images can be captured page by page; a PDF is a single, whole-document upload.
  const canAddMore = pages.length > 0 && !isPdf && pages.length < MAX_PAGES;

  /** Validate and append one or more selected files (a PDF replaces the set). */
  async function onAdd(selected: FileList | File[] | null) {
    setErr(null);
    setErrDetail("");
    const incoming = selected ? Array.from(selected) : [];
    if (incoming.length === 0) return;

    for (const f of incoming) {
      const v = validateUpload({ type: f.type, size: f.size, name: f.name });
      if (!v.ok) {
        if (v.reason === "size") setErrDetail(formatBytes(f.size));
        setErr(v.reason === "missing" ? "type" : v.reason);
        return;
      }
    }

    const pdf = incoming.find((f) => f.type === "application/pdf");
    setPages((prev) => {
      if (pdf) return [pdf]; // a PDF is the whole report — replace any selection.
      // Adding images: if the current selection is a PDF, start fresh.
      const base = prev.length === 1 && prev[0].type === "application/pdf" ? [] : prev;
      const images = incoming.filter((f) => f.type !== "application/pdf");
      const next = [...base, ...images];
      if (next.length > MAX_PAGES) {
        setErr("too_many");
        return next.slice(0, MAX_PAGES);
      }
      return next;
    });
  }

  function movePage(i: number, dir: -1 | 1) {
    setPages((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function removePage(i: number) {
    setErr(null);
    setPages((prev) => prev.filter((_, k) => k !== i));
  }

  async function onSubmit() {
    if (pages.length === 0 || submitting) return;
    if (req.required && !attestationOk) return; // guard (button is also disabled)
    if (!signedIn && !guestConsent) return;
    setSubmitting(true);
    setErr(null);
    try {
      const body = new FormData();
      // Append every page IN ORDER — the server stores them page-01, page-02, …
      for (const p of pages) body.append("file", p);
      if (!signedIn) body.append("guestConsent", guestConsent ? "true" : "false");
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
      if (res.status === 503) {
        setErr("busy");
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
              : err === "too_many"
                ? t("errorTooMany")
                : err === "busy"
                  ? t("errorBusy")
                  : "";

  const submitDisabled =
    pages.length === 0 || submitting || (req.required && !attestationOk) || (!signedIn && !guestConsent);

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
              void onAdd(e.dataTransfer.files ?? null);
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
          multiple
          accept=".pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            void onAdd(e.target.files);
            e.target.value = ""; // allow re-selecting the same file for another page
          }}
        />
        <input
          ref={cameraInput}
          data-testid="camera-input"
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void onAdd(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {/* Multi-page capture — a lab report runs to several pages (10.1). */}
      <p data-testid="multipage-hint" className="mb-3 text-sm text-muted">
        {t("multipageHint")}
      </p>

      {/* The ordered page strip: a thumbnail per captured page, with reorder +
          remove, and an "add another page" affordance (images only). */}
      {pages.length > 0 && (
        <div className="mb-4 space-y-3">
          <p className="text-sm font-medium text-ink" data-testid="pages-count">
            {t("pagesCount", { count: pages.length })}
          </p>
          <ul
            data-testid="page-strip"
            aria-label={t("pageStripLabel")}
            className="flex flex-wrap gap-3"
          >
            {pages.map((p, i) => (
              <li
                key={`${p.name}-${i}`}
                data-testid="page-thumb"
                data-page-name={p.name}
                className="relative flex w-24 flex-col items-center gap-1 rounded-lg border border-hairline bg-surface p-2"
              >
                <div className="flex h-20 w-full items-center justify-center overflow-hidden rounded bg-paper">
                  {p.type.startsWith("image/") && previewUrls[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrls[i]}
                      alt={t("pageLabel", { n: i + 1 })}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText className="size-8 text-brand" aria-hidden />
                  )}
                </div>
                <span className="text-xs text-muted" data-testid="page-number">
                  {t("pageLabel", { n: i + 1 })}
                </span>
                {!isPdf && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="reorder-up"
                      onClick={() => movePage(i, -1)}
                      disabled={i === 0}
                      aria-label={t("moveUp")}
                      className="rounded p-1 text-muted hover:text-ink disabled:opacity-30"
                    >
                      <ChevronUp className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      data-testid="reorder-down"
                      onClick={() => movePage(i, 1)}
                      disabled={i === pages.length - 1}
                      aria-label={t("moveDown")}
                      className="rounded p-1 text-muted hover:text-ink disabled:opacity-30"
                    >
                      <ChevronDown className="size-4" aria-hidden />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  data-testid="remove-page"
                  onClick={() => removePage(i)}
                  aria-label={t("removePage")}
                  className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border border-hairline bg-surface text-muted hover:text-status-warn"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          {canAddMore && (
            <button
              type="button"
              data-testid="add-page"
              onClick={() => fileInput.current?.click()}
              className="inline-flex items-center gap-2 rounded-md border border-brand/40 px-4 py-2 text-sm font-medium text-brand hover:bg-brand/5"
            >
              <Plus className="size-4" aria-hidden />
              {t("addPage")}
            </button>
          )}
        </div>
      )}

      <div className="mb-6 space-y-4">
        {/* Trust microcopy — right at the moment of hesitation */}
        <p
          data-testid="upload-trust"
          className="flex items-center gap-2 text-sm text-muted"
        >
          <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden />
          {documents ? d("formTrust") : t("trust")}
        </p>

        {/* Selected / error feedback */}
        {pages.length > 0 && !err && (
          <p
            data-testid="file-selected"
            className="flex items-center gap-2 text-sm font-medium text-status-good"
          >
            <Check className="size-4 shrink-0" aria-hidden />
            {t("selected")}: {pages[0].name}
            {pages.length === 1 ? ` (${formatBytes(pages[0].size)})` : ""}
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

      {/* Jan 2027 — a guest's consent to reading the report, never pre-ticked.
          The server refuses a guest upload without it (lib/consent/upload-gate). */}
      {!signedIn && (
        <label className="mb-6 flex min-h-11 items-start gap-3" data-testid="guest-consent">
          <input
            type="checkbox"
            checked={guestConsent}
            onChange={(e) => setGuestConsent(e.target.checked)}
            className="size-5 shrink-0 translate-y-0.5"
          />
          <span className="text-sm text-ink">
            {t("guestConsent")}{" "}
            <a href="/legal/privacy" className="underline">
              {t("guestConsentLink")}
            </a>
          </span>
        </label>
      )}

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
