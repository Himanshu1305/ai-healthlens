"use client";

import { useState } from "react";

type Unit = "mgdl" | "mmol";

function a1cToEag(a1c: number): { mgdl: number; mmol: number } {
  const mgdl = 28.7 * a1c - 46.7;
  return { mgdl: Math.round(mgdl), mmol: Math.round((mgdl / 18.016) * 10) / 10 };
}

function eagToA1c(eag: number, unit: Unit): number {
  const mgdl = unit === "mmol" ? eag * 18.016 : eag;
  return Math.round(((mgdl + 46.7) / 28.7) * 10) / 10;
}

function interpretation(a1c: number): { label: string; color: string } {
  if (a1c < 5.7) return { label: "Normal range", color: "text-green-700" };
  if (a1c < 6.5) return { label: "Prediabetes range", color: "text-yellow-700" };
  return { label: "Diabetes range — discuss with your doctor", color: "text-red-700" };
}

export function A1cCalculator() {
  const [mode, setMode] = useState<"a1c" | "eag">("a1c");
  const [a1cInput, setA1cInput] = useState("");
  const [eagInput, setEagInput] = useState("");
  const [unit, setUnit] = useState<Unit>("mgdl");

  const a1cNum = parseFloat(a1cInput);
  const eagNum = parseFloat(eagInput);

  const a1cResult =
    mode === "a1c" && !isNaN(a1cNum) && a1cNum > 0 ? a1cToEag(a1cNum) : null;
  const eagResult =
    mode === "eag" && !isNaN(eagNum) && eagNum > 0 ? eagToA1c(eagNum, unit) : null;

  const interp =
    mode === "a1c" && a1cResult ? interpretation(a1cNum) : eagResult ? interpretation(eagResult) : null;

  return (
    <div className="rounded-xl border border-hairline bg-surface p-5 sm:p-6" data-testid="a1c-calculator">
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setMode("a1c")}
          className={`rounded-md px-4 py-2 text-sm font-medium ${mode === "a1c" ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"}`}
        >
          A1C → eAG
        </button>
        <button
          onClick={() => setMode("eag")}
          className={`rounded-md px-4 py-2 text-sm font-medium ${mode === "eag" ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"}`}
        >
          eAG → A1C
        </button>
      </div>

      {mode === "a1c" ? (
        <div className="space-y-2">
          <label htmlFor="a1c-input" className="block text-sm font-medium text-ink">
            Enter your A1C (%)
          </label>
          <input
            id="a1c-input"
            type="number"
            step="0.1"
            min="3"
            max="20"
            value={a1cInput}
            onChange={(e) => setA1cInput(e.target.value)}
            placeholder="e.g. 6.5"
            className="block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand sm:w-48"
            data-testid="a1c-input"
          />
          {a1cResult && (
            <div className="pt-2 space-y-1" data-testid="a1c-result">
              <p className="text-sm text-muted">Estimated average glucose (eAG):</p>
              <p className="text-2xl font-semibold text-ink">
                {a1cResult.mgdl} mg/dL &nbsp;·&nbsp; {a1cResult.mmol} mmol/L
              </p>
              {interp && (
                <p className={`text-sm font-medium ${interp.color}`}>{interp.label}</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="eag-input" className="block text-sm font-medium text-ink">
            Enter your eAG
          </label>
          <div className="flex gap-2 items-center">
            <input
              id="eag-input"
              type="number"
              step="1"
              min="50"
              max="600"
              value={eagInput}
              onChange={(e) => setEagInput(e.target.value)}
              placeholder={unit === "mgdl" ? "e.g. 140" : "e.g. 7.8"}
              className="block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand sm:w-48"
              data-testid="eag-input"
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
              className="rounded-md border border-hairline bg-background px-2 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
              data-testid="unit-select"
            >
              <option value="mgdl">mg/dL</option>
              <option value="mmol">mmol/L</option>
            </select>
          </div>
          {eagResult !== null && (
            <div className="pt-2 space-y-1" data-testid="eag-result">
              <p className="text-sm text-muted">Estimated A1C:</p>
              <p className="text-2xl font-semibold text-ink">{eagResult}%</p>
              {interp && (
                <p className={`text-sm font-medium ${interp.color}`}>{interp.label}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
