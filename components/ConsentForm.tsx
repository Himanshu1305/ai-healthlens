"use client";

import { useActionState, useState } from "react";
import { TriangleAlert, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { brand } from "@/lib/brand";
import { submitConsent, type ConsentState } from "@/app/(app)/consent/actions";

interface CheckboxRowProps {
  name: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  /** Shown as a small pill next to the label (the one required consent). */
  tag?: string;
  /** A reassurance line under the description (storage safety). */
  note?: string;
}

function CheckboxRow({ name, label, description, checked, onChange, tag, note }: CheckboxRowProps) {
  return (
    <label className="flex cursor-pointer gap-3 rounded-lg border border-hairline bg-surface p-4">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 translate-y-1 accent-[var(--brand)]"
      />
      <span>
        <span className="mb-1 flex flex-wrap items-center gap-2 font-medium text-ink">
          {label}
          {tag && (
            <span
              data-testid={`consent-tag-${name}`}
              className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand"
            >
              {tag}
            </span>
          )}
        </span>
        <span className="block text-sm text-muted">{description}</span>
        {note && (
          <span data-testid={`consent-note-${name}`} className="flex gap-1.5 pt-2 text-sm text-ink/80">
            <ShieldCheck className="size-4 shrink-0 translate-y-0.5 text-brand" aria-hidden />
            {note}
          </span>
        )}
      </span>
    </label>
  );
}

export function ConsentForm({ next }: { next: string }) {
  const t = useTranslations("consent");
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const [c3, setC3] = useState(false);
  const [clientError, setClientError] = useState(false);
  const [state, formAction] = useActionState<ConsentState, FormData>(
    submitConsent,
    {},
  );

  const showError = clientError || state.error === "required";

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!c1) {
          e.preventDefault();
          setClientError(true);
        }
      }}
      className="space-y-4"
    >
      <input type="hidden" name="next" value={next} />

      <CheckboxRow
        name="analysis"
        label={t("c1Label")}
        description={t("c1Desc", { brand: brand.name })}
        tag={t("requiredTag")}
        checked={c1}
        onChange={(v) => {
          setC1(v);
          if (v) setClientError(false);
        }}
      />
      <CheckboxRow
        name="longitudinal_storage"
        label={t("c2Label")}
        description={t("c2Desc")}
        note={t("c2Safety")}
        checked={c2}
        onChange={setC2}
      />
      <CheckboxRow
        name="email"
        label={t("c3Label")}
        description={t("c3Desc")}
        checked={c3}
        onChange={setC3}
      />

      {showError && (
        <p
          data-testid="consent-error"
          className="flex items-center gap-2 text-sm text-status-warn"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {t("requiredError", { brand: brand.name })}
        </p>
      )}

      <button
        type="submit"
        data-testid="consent-continue"
        aria-disabled={!c1}
        className={
          "w-full rounded-md bg-brand px-4 py-3 text-base font-medium text-brand-foreground hover:opacity-95 " +
          (!c1 ? "cursor-not-allowed opacity-50" : "")
        }
      >
        {t("continue")}
      </button>
    </form>
  );
}
