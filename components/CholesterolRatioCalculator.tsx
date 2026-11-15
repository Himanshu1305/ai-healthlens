"use client";

import { useState } from "react";
import { lipidRatios, round1, type LipidUnit, type RatioBand } from "@/lib/calculators/cholesterol";

const INPUT =
  "block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand";

const BAND_LABEL: Record<RatioBand, string> = {
  optimal: "Optimal range",
  borderline: "Borderline range",
  high: "Above the usual range — worth discussing with your doctor",
};
// Never red: borderline/high use the amber token family, optimal the brand green.
const BAND_CLASS: Record<RatioBand, string> = {
  optimal: "text-brand",
  borderline: "text-amber-700",
  high: "text-amber-800",
};

function num(v: string): number | undefined {
  const n = parseFloat(v);
  return isNaN(n) ? undefined : n;
}

/** Cholesterol ratio calculator. All maths lives in lib/calculators/cholesterol.ts. */
export function CholesterolRatioCalculator() {
  const [unit, setUnit] = useState<LipidUnit>("mgdl");
  const [total, setTotal] = useState("");
  const [hdl, setHdl] = useState("");
  const [ldl, setLdl] = useState("");
  const [tg, setTg] = useState("");

  const r = lipidRatios({
    total: num(total) ?? NaN,
    hdl: num(hdl) ?? NaN,
    ldl: num(ldl) ?? NaN,
    triglycerides: num(tg),
  });
  const anyResult = r.tcHdl !== null || r.ldlHdl !== null;
  const ph = (mg: string, mmol: string) => (unit === "mgdl" ? mg : mmol);
  const unitLabel = unit === "mgdl" ? "mg/dL" : "mmol/L";

  const field = (id: string, label: string, value: string, set: (v: string) => void, placeholder: string) => (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step="any"
        min="0"
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
        className={INPUT}
        data-testid={id}
      />
    </div>
  );

  return (
    <div className="space-y-5 rounded-xl border border-hairline bg-surface p-5 sm:p-6" data-testid="cholesterol-calculator">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-ink">Units</span>
        {(["mgdl", "mmol"] as const).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setUnit(u)}
            aria-pressed={unit === u}
            data-testid={`chol-unit-${u}`}
            className={`min-h-11 rounded-md px-4 py-2 text-sm font-medium ${
              unit === u ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"
            }`}
          >
            {u === "mgdl" ? "mg/dL" : "mmol/L"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {field("chol-total", `Total cholesterol (${unitLabel})`, total, setTotal, ph("e.g. 200", "e.g. 5.2"))}
        {field("chol-hdl", `HDL (${unitLabel})`, hdl, setHdl, ph("e.g. 50", "e.g. 1.3"))}
        {field("chol-ldl", `LDL (${unitLabel})`, ldl, setLdl, ph("e.g. 120", "e.g. 3.1"))}
        {field("chol-tg", `Triglycerides (${unitLabel}, optional)`, tg, setTg, ph("e.g. 150", "e.g. 1.7"))}
      </div>

      {anyResult && (
        <div className="space-y-4 border-t border-hairline pt-4" data-testid="chol-result">
          {r.tcHdl !== null && r.tcHdlBand && (
            <div data-testid="chol-tc-hdl">
              <p className="text-sm text-muted">Total cholesterol / HDL ratio</p>
              <p className="text-2xl font-semibold tabular-nums text-ink">{round1(r.tcHdl)}</p>
              <p className={`text-sm font-medium ${BAND_CLASS[r.tcHdlBand]}`}>{BAND_LABEL[r.tcHdlBand]}</p>
            </div>
          )}
          {r.ldlHdl !== null && r.ldlHdlBand && (
            <div data-testid="chol-ldl-hdl">
              <p className="text-sm text-muted">LDL / HDL ratio</p>
              <p className="text-2xl font-semibold tabular-nums text-ink">{round1(r.ldlHdl)}</p>
              <p className={`text-sm font-medium ${BAND_CLASS[r.ldlHdlBand]}`}>{BAND_LABEL[r.ldlHdlBand]}</p>
            </div>
          )}
          {r.nonHdl !== null ? (
            <div data-testid="chol-non-hdl">
              <p className="text-sm text-muted">Non-HDL cholesterol (total minus HDL)</p>
              <p className="text-2xl font-semibold tabular-nums text-ink">
                {unit === "mgdl" ? Math.round(r.nonHdl) : round1(r.nonHdl)}{" "}
                <span className="text-base font-normal text-muted">{unitLabel}</span>
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted">Add your triglycerides to also see non-HDL cholesterol.</p>
          )}
        </div>
      )}
    </div>
  );
}
