"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Check, TriangleAlert, FileUp, Camera } from "lucide-react";
import { useTranslations } from "next-intl";
import { validateUpload, MAX_PDF_PAGES } from "@/lib/upload/validation";

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

/** Best-effort browser PDF page count; returns null if it can't tell. */
async function pdfPageCount(file: File): Promise<number | null> {
  try {
    const text = await file.text();
    const matches = text.match(/\/Type\s*\/Page\b/g);
    return matches ? matches.length : null;
  } catch {
    return null;
  }
}

type ErrKind = "type" | "size" | "pages" | "upload" | null;

export function UploadForm() {
  const t = useTranslations("upload");
  const router = useRouter();
  const [tab, setTab] = useState<"file" | "camera">("file");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<ErrKind>(null);
  const [errDetail, setErrDetail] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  async function onSelect(selected: File | null) {
    setErr(null);
    setErrDetail("");
    setFile(null);
    if (!selected) return;

    const v = validateUpload({ type: selected.type, size: selected.size });
    if (!v.ok) {
      if (v.reason === "size") setErrDetail(formatBytes(selected.size));
      setErr(v.reason === "missing" ? "type" : v.reason);
      return;
    }
    if (selected.type === "application/pdf") {
      const pages = await pdfPageCount(selected);
      if (pages !== null && pages > MAX_PDF_PAGES) {
        setErr("pages");
        return;
      }
    }
    setFile(selected);
  }

  async function onSubmit() {
    if (!file || submitting) return;
    setSubmitting(true);
    setErr(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/reports", { method: "POST", body });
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
        : err === "pages"
          ? t("errorPages")
          : err === "upload"
            ? t("errorUpload")
            : "";

  return (
    <div data-testid="upload-form">
      {/* Tabs */}
      <div className="flex gap-2 rounded-lg border border-hairline bg-surface p-1">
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

      <div className="mt-4">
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
          accept=".pdf,image/jpeg,image/png"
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

      {/* Trust microcopy — right at the moment of hesitation */}
      <p
        data-testid="upload-trust"
        className="mt-3 flex items-center gap-2 text-sm text-muted"
      >
        <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden />
        {t("trust")}
      </p>

      {/* Selected / error feedback */}
      {file && !err && (
        <p
          data-testid="file-selected"
          className="mt-4 flex items-center gap-2 text-sm font-medium text-status-good"
        >
          <Check className="size-4 shrink-0" aria-hidden />
          {t("selected")}: {file.name} ({formatBytes(file.size)})
        </p>
      )}
      {err && (
        <p
          data-testid="upload-error"
          className="mt-4 flex items-center gap-2 text-sm text-status-warn"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {errorMessage}
          {err === "upload" && (
            <button
              type="button"
              onClick={onSubmit}
              className="underline"
            >
              {t("retry")}
            </button>
          )}
        </p>
      )}

      <button
        type="button"
        data-testid="upload-submit"
        onClick={onSubmit}
        disabled={!file || submitting}
        aria-disabled={!file || submitting}
        className="mt-6 w-full rounded-md bg-brand px-5 py-3 text-base font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </div>
  );
}
