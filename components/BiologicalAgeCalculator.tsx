"use client";

import { useState } from "react";
import Link from "next/link";
import {
  phenoAge,
  phenoAgeBand,
  phenoAgeInputsValid,
  CRP_FLOOR_MG_L,
  type PhenoAgeInputs,
} from "@/lib/calculators/phenoage";

/**
 * Client widget for the biological age (PhenoAge) calculator. All maths lives in
 * lib/calculators/phenoage.ts. Inputs are the units most lab reports print.
 */

const INPUT =
  "block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand";

type Key = keyof PhenoAgeInputs;

const FIELDS: { key: Key; label: string; unit: string; placeholder: string; test: string }[] = [
  { key: "age", label: "Your age", unit: "years", placeholder: "e.g. 45", test: "" },
  { key: "albuminGdl", label: "Albumin", unit: "g/dL", placeholder: "e.g. 4.4", test: "Liver function test (LFT)" },
  { key: "creatinineMgdl", label: "Creatinine", unit: "mg/dL", placeholder: "e.g. 0.9", test: "Kidney function test (KFT/RFT)" },
  { key: "glucoseMgdl", label: "Fasting glucose", unit: "mg/dL", placeholder: "e.g. 92", test: "Blood sugar" },
  { key: "crpMgL", label: "CRP (C-reactive protein)", unit: "mg/L", placeholder: "e.g. 1.2", test: "CRP or hs-CRP" },
  { key: "lymphocytePct", label: "Lymphocytes", unit: "%", placeholder: "e.g. 32", test: "CBC differential" },
  { key: "mcvFl", label: "MCV", unit: "fL", placeholder: "e.g. 88", test: "CBC" },
  { key: "rdwPct", label: "RDW (RDW-CV)", unit: "%", placeholder: "e.g. 13.1", test: "CBC" },
  { key: "alpUL", label: "Alkaline phosphatase (ALP)", unit: "U/L", placeholder: "e.g. 75", test: "Liver function test (LFT)" },
  { key: "wbcThousand", label: "White blood cells (WBC / TLC)", unit: "×10³/µL", placeholder: "e.g. 6.5", test: "CBC" },
];

export function BiologicalAgeCalculator() {
  const [v, setV] = useState<Record<Key, string>>(
    Object.fromEntries(FIELDS.map((f) => [f.key, ""])) as Record<Key, string>,
  );
  const inputs = Object.fromEntries(
    FIELDS.map((f) => [f.key, v[f.key].trim() === "" ? NaN : parseFloat(v[f.key])]),
  ) as unknown as PhenoAgeInputs;
  const filled = FIELDS.filter((f) => v[f.key].trim() !== "").length;
  const valid = phenoAgeInputsValid(inputs);
  const result = valid ? phenoAge(inputs) : NaN;
  const band = Number.isFinite(result) ? phenoAgeBand(result, inputs.age) : null;
  const gap = Number.isFinite(result) ? result - inputs.age : 0;

  return (
    <div className="space-y-4 rounded-xl border border-hairline bg-surface p-5 sm:p-6" data-testid="bioage-calculator">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1">
            <label htmlFor={`bioage-${f.key}`} className="block text-sm font-medium text-ink">
              {f.label} <span className="font-normal text-muted">({f.unit})</span>
            </label>
            <input
              id={`bioage-${f.key}`}
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={v[f.key]}
              onChange={(e) => setV((s) => ({ ...s, [f.key]: e.target.value }))}
              placeholder={f.placeholder}
              className={INPUT}
              data-testid={`bioage-${f.key}-input`}
            />
            {f.test && <p className="text-xs text-muted">Found in: {f.test}</p>}
          </div>
        ))}
      </div>

      {band ? (
        <div className="space-y-1 border-t border-hairline pt-4" data-testid="bioage-result">
          <p className="text-sm text-muted">Your estimated biological age (PhenoAge):</p>
          <p className="text-3xl font-semibold tabular-nums text-ink">
            {result.toFixed(1)} <span className="text-base font-normal text-muted">years</span>
          </p>
          <p className="text-sm font-medium text-brand">{band.label}</p>
          <p className="text-sm text-muted">
            That is {Math.abs(gap).toFixed(1)} years {gap < 0 ? "younger" : "older"} than your calendar age of{" "}
            {inputs.age}. One result is a snapshot: what matters most is the trend across reports, read with your
            doctor.
          </p>
          {inputs.crpMgL < CRP_FLOOR_MG_L && (
            <p className="text-xs text-muted">CRP below {CRP_FLOOR_MG_L} mg/L was counted as {CRP_FLOOR_MG_L} mg/L.</p>
          )}
        </div>
      ) : filled > 0 ? (
        <p className="text-sm text-muted" data-testid="bioage-incomplete">
          Enter all 10 values from the same set of reports ({filled} of 10 entered). Check the units match the ones
          shown — for example, creatinine in mg/dL and CRP in mg/L.
        </p>
      ) : null}

      <p className="text-xs text-muted">
        Don&apos;t want to type?{" "}
        <Link href="/analyze" className="text-brand underline underline-offset-4">
          Upload your report
        </Link>{" "}
        and we will read every value for you.
      </p>
    </div>
  );
}
