"use client";

import { useState } from "react";
import {
  ckdEpi2021,
  creatinineToMgDl,
  egfrStage,
  type CreatinineUnit,
  type Sex,
} from "@/lib/calculators/egfr";

const INPUT =
  "block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand";

/** eGFR calculator (CKD-EPI 2021). All maths lives in lib/calculators/egfr.ts. */
export function EgfrCalculator() {
  const [creatinine, setCreatinine] = useState("");
  const [unit, setUnit] = useState<CreatinineUnit>("mgdl");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<Sex>("female");

  const scrNum = parseFloat(creatinine);
  const ageNum = parseFloat(age);
  const scrMgDl = creatinineToMgDl(scrNum, unit);

  const scrValid = !isNaN(scrNum) && scrMgDl >= 0.2 && scrMgDl <= 20;
  const ageValid = !isNaN(ageNum) && ageNum >= 18 && ageNum <= 110;
  const result = scrValid && ageValid ? ckdEpi2021(scrMgDl, ageNum, sex) : null;
  const stage = result !== null && Number.isFinite(result) ? egfrStage(result) : null;

  return (
    <div className="rounded-xl border border-hairline bg-surface p-5 sm:p-6" data-testid="egfr-calculator">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="egfr-creatinine" className="block text-sm font-medium text-ink">
            Serum creatinine
          </label>
          <div className="flex items-center gap-2">
            <input
              id="egfr-creatinine"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={creatinine}
              onChange={(e) => setCreatinine(e.target.value)}
              placeholder={unit === "mgdl" ? "e.g. 0.9" : "e.g. 80"}
              className={INPUT}
              data-testid="egfr-creatinine-input"
            />
            <select
              aria-label="Creatinine unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as CreatinineUnit)}
              className="rounded-md border border-hairline bg-background px-2 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
              data-testid="egfr-unit-select"
            >
              <option value="mgdl">mg/dL</option>
              <option value="umol">μmol/L</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="egfr-age" className="block text-sm font-medium text-ink">
            Age (years)
          </label>
          <input
            id="egfr-age"
            type="number"
            inputMode="numeric"
            step="1"
            min="18"
            max="110"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="e.g. 45"
            className={INPUT}
            data-testid="egfr-age-input"
          />
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="block text-sm font-medium text-ink">Sex used in the formula</legend>
        <div className="mt-2 flex gap-3">
          {(["female", "male"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSex(s)}
              aria-pressed={sex === s}
              data-testid={`egfr-sex-${s}`}
              className={`min-h-11 rounded-md px-4 py-2 text-sm font-medium capitalize ${
                sex === s ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      {(creatinine !== "" || age !== "") && !result && (
        <p className="mt-4 text-sm text-muted" data-testid="egfr-hint">
          Enter a creatinine value and an age of 18 or over to see your result.
        </p>
      )}

      {result !== null && stage && (
        <div className="mt-5 space-y-1 border-t border-hairline pt-4" data-testid="egfr-result">
          <p className="text-sm text-muted">Estimated GFR (eGFR):</p>
          <p className="text-3xl font-semibold tabular-nums text-ink">
            {Math.round(result)} <span className="text-base font-normal text-muted">mL/min/1.73m²</span>
          </p>
          <p className="text-sm font-medium text-brand" data-testid="egfr-stage">
            Stage {stage.stage} — {stage.label}
          </p>
          <p className="text-sm text-muted">
            A stage is only a guide from one number. Worth discussing with your doctor.
          </p>
        </div>
      )}
    </div>
  );
}
