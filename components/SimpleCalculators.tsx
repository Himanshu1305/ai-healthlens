"use client";

import { useState, type ReactNode } from "react";
import {
  bmi,
  bmiBandAsian,
  bmiBandWho,
  feetInchesToCm,
  poundsToKg,
  homaIr,
  homaBand,
  anionGap,
  albuminCorrectedAnionGap,
  anionGapBand,
  correctedCalcium,
  calciumToMgDl,
  albuminToGdl,
  calciumBand,
  r1,
  type GlucoseUnit,
  type CalciumUnit,
} from "@/lib/calculators/simple";

/**
 * Client widgets for the BMI, HOMA-IR, anion gap and corrected calcium
 * calculators. All maths lives in lib/calculators/simple.ts.
 */

const INPUT =
  "block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand";
const SELECT =
  "rounded-md border border-hairline bg-background px-2 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand";

function num(s: string): number {
  return s.trim() === "" ? NaN : parseFloat(s);
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  unit,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  unit?: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={INPUT}
          data-testid={`${id}-input`}
        />
        {unit}
      </div>
    </div>
  );
}

function Shell({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <div className="space-y-4 rounded-xl border border-hairline bg-surface p-5 sm:p-6" data-testid={testId}>
      {children}
    </div>
  );
}

function Result({
  testId,
  label,
  value,
  unit,
  band,
  note,
}: {
  testId: string;
  label: string;
  value: number;
  unit: string;
  band: string;
  note?: ReactNode;
}) {
  return (
    <div className="space-y-1 border-t border-hairline pt-4" data-testid={testId}>
      <p className="text-sm text-muted">{label}</p>
      <p className="text-3xl font-semibold tabular-nums text-ink">
        {value} <span className="text-base font-normal text-muted">{unit}</span>
      </p>
      <p className="text-sm font-medium text-brand">{band}</p>
      {note && <div className="text-sm text-muted">{note}</div>}
    </div>
  );
}

// ─── BMI ──────────────────────────────────────────────────────────────────

export function BmiCalculator() {
  const [system, setSystem] = useState<"metric" | "imperial">("metric");
  const [cm, setCm] = useState("");
  const [ft, setFt] = useState("");
  const [inch, setInch] = useState("");
  const [weight, setWeight] = useState("");

  const heightCm =
    system === "metric" ? num(cm) : feetInchesToCm(num(ft) || 0, num(inch) || 0) || NaN;
  const weightKg = system === "metric" ? num(weight) : poundsToKg(num(weight));
  const valid = heightCm >= 90 && heightCm <= 250 && weightKg >= 20 && weightKg <= 350;
  const value = valid ? bmi(weightKg, heightCm) : NaN;

  return (
    <Shell testId="bmi-calculator">
      <div className="flex gap-3">
        {(["metric", "imperial"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSystem(s)}
            aria-pressed={system === s}
            className={`min-h-11 rounded-md px-4 py-2 text-sm font-medium ${
              system === s ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"
            }`}
          >
            {s === "metric" ? "cm / kg" : "ft-in / lb"}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {system === "metric" ? (
          <Field id="bmi-height" label="Height (cm)" value={cm} onChange={setCm} placeholder="e.g. 165" />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Field id="bmi-feet" label="Height (feet)" value={ft} onChange={setFt} placeholder="e.g. 5" />
            <Field id="bmi-inches" label="Inches" value={inch} onChange={setInch} placeholder="e.g. 6" />
          </div>
        )}
        <Field
          id="bmi-weight"
          label={system === "metric" ? "Weight (kg)" : "Weight (lb)"}
          value={weight}
          onChange={setWeight}
          placeholder={system === "metric" ? "e.g. 68" : "e.g. 150"}
        />
      </div>
      {Number.isFinite(value) ? (
        <Result
          testId="bmi-result"
          label="Your BMI:"
          value={r1(value)}
          unit="kg/m²"
          band={`Indian / Asian cut-offs: ${bmiBandAsian(value).label}`}
          note={<p>Global WHO cut-offs: {bmiBandWho(value).label}</p>}
        />
      ) : (
        (cm || ft || weight) && (
          <p className="text-sm text-muted">Enter your height and weight to see your BMI.</p>
        )
      )}
    </Shell>
  );
}

// ─── HOMA-IR ──────────────────────────────────────────────────────────────

export function HomaIrCalculator() {
  const [glucose, setGlucose] = useState("");
  const [unit, setUnit] = useState<GlucoseUnit>("mgdl");
  const [insulin, setInsulin] = useState("");
  const g = num(glucose);
  const ins = num(insulin);
  const gMgdl = unit === "mmol" ? g * 18.016 : g;
  const valid = gMgdl >= 40 && gMgdl <= 600 && ins > 0 && ins <= 300;
  const value = valid ? homaIr(g, unit, ins) : NaN;

  return (
    <Shell testId="homa-calculator">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="homa-glucose"
          label="Fasting glucose"
          value={glucose}
          onChange={setGlucose}
          placeholder={unit === "mgdl" ? "e.g. 95" : "e.g. 5.3"}
          unit={
            <select aria-label="Glucose unit" value={unit} onChange={(e) => setUnit(e.target.value as GlucoseUnit)} className={SELECT}>
              <option value="mgdl">mg/dL</option>
              <option value="mmol">mmol/L</option>
            </select>
          }
        />
        <Field
          id="homa-insulin"
          label="Fasting insulin (µIU/mL)"
          value={insulin}
          onChange={setInsulin}
          placeholder="e.g. 8"
        />
      </div>
      {Number.isFinite(value) ? (
        <Result testId="homa-result" label="Your HOMA-IR:" value={r1(value)} unit="" band={homaBand(value).label} />
      ) : (
        (glucose || insulin) && (
          <p className="text-sm text-muted">Enter fasting glucose and fasting insulin from the same sample.</p>
        )
      )}
    </Shell>
  );
}

// ─── Anion gap ────────────────────────────────────────────────────────────

export function AnionGapCalculator() {
  const [na, setNa] = useState("");
  const [cl, setCl] = useState("");
  const [hco3, setHco3] = useState("");
  const [k, setK] = useState("");
  const [alb, setAlb] = useState("");
  const kNum = num(k);
  const withK = kNum > 0;
  const valid = num(na) >= 100 && num(na) <= 180 && num(cl) >= 60 && num(cl) <= 140 && num(hco3) >= 2 && num(hco3) <= 60;
  const value = valid ? anionGap(num(na), num(cl), num(hco3), withK ? kNum : undefined) : NaN;
  const corrected = Number.isFinite(value) && num(alb) > 0 ? albuminCorrectedAnionGap(value, num(alb)) : NaN;
  const shown = Number.isFinite(corrected) ? corrected : value;

  return (
    <Shell testId="anion-gap-calculator">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="ag-sodium" label="Sodium (mEq/L)" value={na} onChange={setNa} placeholder="e.g. 140" />
        <Field id="ag-chloride" label="Chloride (mEq/L)" value={cl} onChange={setCl} placeholder="e.g. 104" />
        <Field id="ag-bicarbonate" label="Bicarbonate (mEq/L)" value={hco3} onChange={setHco3} placeholder="e.g. 24" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ag-potassium" label="Potassium (optional, mEq/L)" value={k} onChange={setK} placeholder="e.g. 4.2" />
        <Field id="ag-albumin" label="Albumin (optional, g/dL)" value={alb} onChange={setAlb} placeholder="e.g. 4.0" />
      </div>
      {Number.isFinite(value) ? (
        <Result
          testId="anion-gap-result"
          label="Your anion gap:"
          value={r1(value)}
          unit="mEq/L"
          band={anionGapBand(shown, withK).label + (Number.isFinite(corrected) ? " (after albumin correction)" : "")}
          note={
            <>
              {Number.isFinite(corrected) && <p>Albumin-corrected anion gap: {r1(corrected)} mEq/L</p>}
              <p>Usual range {withK ? "with" : "without"} potassium: {anionGapBand(10, withK).range} mEq/L. Labs vary.</p>
            </>
          }
        />
      ) : (
        (na || cl || hco3) && <p className="text-sm text-muted">Enter sodium, chloride and bicarbonate from the same report.</p>
      )}
    </Shell>
  );
}

// ─── Corrected calcium ────────────────────────────────────────────────────

export function CorrectedCalciumCalculator() {
  const [ca, setCa] = useState("");
  const [caUnit, setCaUnit] = useState<CalciumUnit>("mgdl");
  const [alb, setAlb] = useState("");
  const [albUnit, setAlbUnit] = useState<"gdl" | "gl">("gdl");
  const caMgdl = calciumToMgDl(num(ca), caUnit);
  const albGdl = albuminToGdl(num(alb), albUnit);
  const valid = caMgdl >= 4 && caMgdl <= 18 && albGdl >= 1 && albGdl <= 6.5;
  const value = valid ? correctedCalcium(caMgdl, albGdl) : NaN;

  return (
    <Shell testId="corrected-calcium-calculator">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="cc-calcium"
          label="Total calcium"
          value={ca}
          onChange={setCa}
          placeholder={caUnit === "mgdl" ? "e.g. 8.2" : "e.g. 2.05"}
          unit={
            <select aria-label="Calcium unit" value={caUnit} onChange={(e) => setCaUnit(e.target.value as CalciumUnit)} className={SELECT}>
              <option value="mgdl">mg/dL</option>
              <option value="mmol">mmol/L</option>
            </select>
          }
        />
        <Field
          id="cc-albumin"
          label="Albumin"
          value={alb}
          onChange={setAlb}
          placeholder={albUnit === "gdl" ? "e.g. 3.2" : "e.g. 32"}
          unit={
            <select aria-label="Albumin unit" value={albUnit} onChange={(e) => setAlbUnit(e.target.value as "gdl" | "gl")} className={SELECT}>
              <option value="gdl">g/dL</option>
              <option value="gl">g/L</option>
            </select>
          }
        />
      </div>
      {Number.isFinite(value) ? (
        <Result
          testId="corrected-calcium-result"
          label="Corrected calcium:"
          value={r1(value)}
          unit="mg/dL"
          band={calciumBand(value).label}
          note={<p>That is {Math.round((value / 4.008) * 100) / 100} mmol/L. Usual range about 8.5–10.2 mg/dL.</p>}
        />
      ) : (
        (ca || alb) && <p className="text-sm text-muted">Enter total calcium and albumin from the same report.</p>
      )}
    </Shell>
  );
}
