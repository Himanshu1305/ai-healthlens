"use client";

/**
 * ManualEntryForm — /enter-results. Search or paste tests, check the rows, send
 * them to POST /api/reports/manual. The unit field is never pre-filled: a guessed
 * unit could compare a value with the wrong range.
 */
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus, Search, TriangleAlert, X } from "lucide-react";
import type { UploadMember } from "@/components/UploadForm";
import { decideAttestation, validateAttestation } from "@/lib/consent/third-party";
import {
  MANUAL_MAX_NAME,
  MANUAL_MAX_ROWS,
  MANUAL_MAX_UNIT,
  parseStrictNumber,
} from "@/lib/manual/number";
import { parsePasted, type PastedRow } from "@/lib/manual/paste";

export interface TestOption {
  name: string;
  aka: string[];
}

type Row = PastedRow & { id: number };

type Err =
  | { key: "errNoRows" | "errRows" | "errLimit" | "errUnavailable" | "errGeneric" | "errBusy" }
  | { key: "errRate"; seconds: number };

const EMPTY: PastedRow = { name: "", value: "", unit: "", low: "", high: "" };

const isBlank = (r: PastedRow) => !r.name.trim() && !r.value.trim();

/** A row the server would refuse. */
function isBadRow(r: PastedRow): boolean {
  if (!/\p{L}/u.test(r.name) || parseStrictNumber(r.value) === null) return true;
  const low = r.low.trim() ? parseStrictNumber(r.low) : null;
  const high = r.high.trim() ? parseStrictNumber(r.high) : null;
  if ((r.low.trim() && low === null) || (r.high.trim() && high === null)) return true;
  return low !== null && high !== null && low > high;
}

const INPUT =
  "min-h-11 w-full min-w-0 rounded-md border border-hairline bg-paper px-3 py-2 text-base text-ink";

export function ManualEntryForm({
  tests,
  members = [],
  signedIn = true,
}: {
  tests: TestOption[];
  members?: UploadMember[];
  /** Guests see a consent tick-box (checked again on the server). */
  signedIn?: boolean;
}) {
  const t = useTranslations("manual");
  const u = useTranslations("upload");
  const [guestConsent, setGuestConsent] = useState(false);
  const router = useRouter();
  const listId = useId();
  const nextId = useRef(1);

  const [rows, setRows] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const [paste, setPaste] = useState("");
  const [pasted, setPasted] = useState<{ added: number; skipped: string[] } | null>(null);
  const [showBad, setShowBad] = useState(false);
  const [err, setErr] = useState<Err | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [forWhom, setForWhom] = useState("self");
  const [permission, setPermission] = useState(false);
  const [minorGuardian, setMinorGuardian] = useState(false);
  const [signature, setSignature] = useState("");

  const member = members.find((m) => m.id === forWhom);
  const req = decideAttestation({ isForSelf: !member, memberIsMinor: member?.isMinor ?? false });
  const attestationOk = validateAttestation(
    { permissionGranted: permission, minorGuardianConfirmed: minorGuardian, signature },
    req,
  );

  const q = query.trim().toLowerCase();
  // Best match first: the shortest name or alias that STARTS with what was typed
  // ("haemo" → Haemoglobin before Haemoglobin A1c), then matches inside a name.
  const score = (x: TestOption) =>
    Math.min(
      ...[x.name, ...x.aka].map((n) => {
        const at = n.toLowerCase().indexOf(q);
        return at < 0 ? Infinity : (at === 0 ? 0 : 1000) + n.length;
      }),
    );
  const hits = q
    ? tests
        .map((x) => ({ x, s: score(x) }))
        .filter((h) => h.s !== Infinity)
        .sort((a, b) => a.s - b.s)
        .slice(0, 6)
        .map((h) => h.x)
    : [];

  function addRows(incoming: PastedRow[]): number {
    const room = MANUAL_MAX_ROWS - rows.filter((r) => !isBlank(r)).length;
    const added = incoming.slice(0, Math.max(0, room)).map((r) => ({ ...r, id: nextId.current++ }));
    setRows((prev) => [...prev.filter((r) => !isBlank(r) || incoming.length === 1), ...added]);
    setErr(null);
    return added.length;
  }

  function addNamed(name: string) {
    if (rows.length >= MANUAL_MAX_ROWS) return;
    const id = nextId.current;
    addRows([{ ...EMPTY, name: name.slice(0, MANUAL_MAX_NAME) }]);
    setQuery("");
    // Move to the value field of the new row.
    requestAnimationFrame(() => document.getElementById(`${listId}-value-${id}`)?.focus());
  }

  function update(id: number, field: keyof PastedRow, value: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }

  function onPaste() {
    const parsed = parsePasted(paste);
    const added = addRows(parsed.rows);
    setPasted({ added, skipped: parsed.skipped });
    if (parsed.skipped.length === 0) setPaste("");
    else setPaste(parsed.skipped.join("\n"));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || (req.required && !attestationOk) || (!signedIn && !guestConsent)) return;
    const filled = rows.filter((r) => !isBlank(r));
    if (filled.length === 0) return setErr({ key: "errNoRows" });
    if (filled.some(isBadRow)) {
      setShowBad(true);
      return setErr({ key: "errRows" });
    }
    setSubmitting(true);
    setErr(null);
    try {
      const res = await fetch("/api/reports/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: filled.map(({ name, value, unit, low, high }) => ({
            name: name.trim(),
            value: value.trim(),
            unit: unit.trim(),
            low: low.trim(),
            high: high.trim(),
          })),
          ...(!signedIn ? { guestConsent } : {}),
          ...(member
            ? {
                memberId: member.id,
                permissionGranted: permission,
                minorGuardian,
                signature: signature.trim(),
              }
            : {}),
        }),
      });
      if (res.ok) {
        const { reportId } = (await res.json()) as { reportId: string };
        router.push(`/results/${reportId}`);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        retryAfterSeconds?: number;
      };
      if (res.status === 402) setErr({ key: "errLimit" });
      else if (res.status === 503) setErr({ key: "errBusy" });
      else if (res.status === 429) setErr({ key: "errRate", seconds: body.retryAfterSeconds ?? 60 });
      else if (body.error === "manual_unavailable") setErr({ key: "errUnavailable" });
      else if (res.status === 400) setErr({ key: "errRows" });
      else setErr({ key: "errGeneric" });
    } catch {
      setErr({ key: "errGeneric" });
    }
    setSubmitting(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5" data-testid="manual-form">
      {members.length > 0 && (
        <label className="block space-y-1.5">
          <span className="block text-sm font-medium text-ink">{u("whoseReport")}</span>
          <select
            value={forWhom}
            onChange={(e) => {
              setForWhom(e.target.value);
              setPermission(false);
              setMinorGuardian(false);
              setSignature("");
            }}
            className={INPUT}
          >
            <option value="self">{u("forSelf")}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="space-y-2">
        <label htmlFor={`${listId}-search`} className="block text-sm font-medium text-ink">
          {t("searchLabel")}
        </label>
        <div className="flex min-h-12 items-center gap-2 rounded-xl border-2 border-brand bg-surface px-3">
          <Search className="size-4 shrink-0 text-brand" aria-hidden />
          <input
            id={`${listId}-search`}
            data-testid="manual-search"
            type="search"
            autoComplete="off"
            maxLength={MANUAL_MAX_NAME}
            value={query}
            placeholder={t("searchPlaceholder")}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              if (q) addNamed(hits[0]?.name ?? query.trim());
            }}
            aria-controls={listId}
            className="min-w-0 flex-1 border-0 bg-transparent py-2 text-base text-ink outline-none"
          />
        </div>
        {q && (
          <ul id={listId} className="rounded-xl border border-hairline bg-surface p-1.5">
            {hits.map((h) => (
              <li key={h.name}>
                <button
                  type="button"
                  onClick={() => addNamed(h.name)}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-start text-ink hover:bg-paper"
                >
                  <Plus className="size-4 shrink-0 text-brand" aria-hidden />
                  {h.name}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                data-testid="manual-add-typed"
                onClick={() => addNamed(query.trim())}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-start text-muted hover:bg-paper"
              >
                <Plus className="size-4 shrink-0 text-brand" aria-hidden />
                {t("addTyped", { name: query.trim() })}
              </button>
            </li>
          </ul>
        )}
        <button
          type="button"
          onClick={() => addNamed("")}
          disabled={rows.length >= MANUAL_MAX_ROWS}
          className="min-h-11 text-sm font-medium text-brand underline underline-offset-2 disabled:opacity-50"
        >
          {t("addEmpty")}
        </button>
      </div>

      <details className="rounded-xl border border-hairline bg-surface px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-ink">{t("pasteToggle")}</summary>
        <div className="space-y-3 pt-3">
          <p id={`${listId}-pastehelp`} className="text-sm text-muted">
            {t("pasteHelp")}
          </p>
          <textarea
            data-testid="manual-paste"
            rows={4}
            dir="ltr"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            aria-describedby={`${listId}-pastehelp`}
            className={INPUT}
          />
          <button
            type="button"
            data-testid="manual-paste-add"
            onClick={onPaste}
            disabled={!paste.trim()}
            className="min-h-11 rounded-md border border-brand px-4 text-sm font-medium text-brand disabled:opacity-50"
          >
            {t("pasteButton")}
          </button>
          {pasted && (
            <div role="status" className="space-y-1 text-sm">
              <p className="text-ink">{t("pasteAdded", { count: pasted.added })}</p>
              {pasted.skipped.length > 0 && (
                <>
                  <p className="text-status-warn">{t("pasteSkipped")}</p>
                  <ul className="list-inside list-disc text-muted" dir="ltr">
                    {pasted.skipped.map((line, i) => (
                      <li key={i} className="break-words">
                        {line}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      </details>

      {rows.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="pb-2 font-serif text-xl font-semibold text-ink">
            {t("rowsHeading", { count: rows.length, max: MANUAL_MAX_ROWS })}
          </legend>
          <p className="text-sm text-muted">
            {t("unitHint")} {t("rangeHint")}
          </p>
          <ul className="space-y-3">
            {rows.map((r) => {
              const bad = showBad && !isBlank(r) && isBadRow(r);
              const field = (key: keyof PastedRow, label: string, max: number, numeric: boolean) => (
                <label className="block min-w-0 space-y-1">
                  <span className="block text-xs text-muted">{label}</span>
                  <input
                    id={key === "value" ? `${listId}-value-${r.id}` : undefined}
                    data-testid={`manual-${key}`}
                    type="text"
                    inputMode={numeric ? "decimal" : undefined}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    dir={numeric || key === "unit" ? "ltr" : undefined}
                    maxLength={max}
                    value={r[key]}
                    placeholder={key === "unit" ? t("unitPlaceholder") : undefined}
                    onChange={(e) => update(r.id, key, e.target.value)}
                    className={INPUT}
                  />
                </label>
              );
              return (
                <li
                  key={r.id}
                  data-testid="manual-row"
                  data-invalid={bad || undefined}
                  className={
                    "space-y-2 rounded-xl border bg-surface p-3 " +
                    (bad ? "border-status-warn" : "border-hairline")
                  }
                >
                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      {field("name", t("colTest"), MANUAL_MAX_NAME, false)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                      aria-label={t("remove", { name: r.name || t("colTest") })}
                      className="flex size-11 shrink-0 items-center justify-center rounded-md border border-hairline text-muted hover:text-status-warn"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {field("value", t("colValue"), 20, true)}
                    {field("unit", t("colUnit"), MANUAL_MAX_UNIT, false)}
                    {field("low", t("colLow"), 20, true)}
                    {field("high", t("colHigh"), 20, true)}
                  </div>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {req.required && (
        <div className="space-y-3 rounded-lg border border-status-warn/30 bg-status-warn/5 p-4">
          <p className="font-medium text-ink">{u("attestTitle")}</p>
          <label className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              checked={permission}
              onChange={(e) => setPermission(e.target.checked)}
              className="size-5 shrink-0 translate-y-0.5"
            />
            <span className="text-sm text-ink">{u("attestPermission")}</span>
          </label>
          {req.showMinorCheckbox && (
            <label className="flex min-h-11 items-start gap-3">
              <input
                type="checkbox"
                checked={minorGuardian}
                onChange={(e) => setMinorGuardian(e.target.checked)}
                className="size-5 shrink-0 translate-y-0.5"
              />
              <span className="text-sm text-ink">{u("attestMinor")}</span>
            </label>
          )}
          <label className="block space-y-1">
            <span className="block text-sm font-medium text-ink">{u("attestSignatureLabel")}</span>
            <input
              type="text"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder={u("attestSignaturePlaceholder")}
              autoComplete="off"
              maxLength={MANUAL_MAX_NAME}
              className={INPUT}
            />
          </label>
        </div>
      )}

      {err && (
        <p role="alert" data-testid="manual-error" className="flex items-start gap-2 text-sm text-status-warn">
          <TriangleAlert className="size-4 shrink-0 translate-y-0.5" aria-hidden />
          <span>
            {err.key === "errRate" ? t("errRate", { seconds: err.seconds }) : t(err.key)}
            {err.key === "errLimit" && (
              <>
                {" "}
                <a href="/pricing" className="underline">
                  {t("seePlans")}
                </a>
              </>
            )}
          </span>
        </p>
      )}

      {!signedIn && (
        <label className="flex min-h-11 items-start gap-3" data-testid="guest-consent">
          <input
            type="checkbox"
            checked={guestConsent}
            onChange={(e) => setGuestConsent(e.target.checked)}
            className="size-5 shrink-0 translate-y-0.5"
          />
          <span className="text-sm text-ink">
            {u("guestConsent")}{" "}
            <a href="/legal/privacy" className="underline">
              {u("guestConsentLink")}
            </a>
          </span>
        </label>
      )}

      <button
        type="submit"
        data-testid="manual-submit"
        disabled={submitting || (req.required && !attestationOk) || (!signedIn && !guestConsent)}
        className="min-h-12 w-full rounded-md bg-brand px-5 py-3 text-base font-medium text-brand-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
