/**
 * fixtures/mock-report.ts — the single source of mock analysis data.
 *
 * Used by the results page AND its tests so mock data is never duplicated.
 * TODO: remove once the real pipeline (Day 3) populates the analyses table.
 */
export const MOCK_REPORT_PARAMETERS = [
  { canonical: 'Hemoglobin', value: 14.2, unit: 'g/dL', refLow: 13.0, refHigh: 17.0, flag: 'normal' },
  { canonical: 'LDL Cholesterol', value: 148, unit: 'mg/dL', refLow: 0, refHigh: 130, flag: 'borderline_high' },
  { canonical: 'TSH', value: 3.2, unit: 'µIU/mL', refLow: 0.27, refHigh: 4.20, flag: 'normal' },
  { canonical: 'Vitamin D (25-OH)', value: 18, unit: 'ng/mL', refLow: 30, refHigh: 100, flag: 'low' },
  { canonical: 'HbA1c', value: 5.4, unit: '%', refLow: 0, refHigh: 5.7, flag: 'normal' },
  { canonical: 'Total Cholesterol', value: 185, unit: 'mg/dL', refLow: 0, refHigh: 200, flag: 'normal' },
  { canonical: 'HDL Cholesterol', value: 52, unit: 'mg/dL', refLow: 40, refHigh: 999, flag: 'normal' },
  { canonical: 'Triglycerides', value: 142, unit: 'mg/dL', refLow: 0, refHigh: 150, flag: 'normal' },
  { canonical: 'Creatinine', value: 0.9, unit: 'mg/dL', refLow: 0.7, refHigh: 1.2, flag: 'normal' },
  { canonical: 'Sodium', value: 139, unit: 'mEq/L', refLow: 136, refHigh: 145, flag: 'normal' },
  { canonical: 'Potassium', value: 4.1, unit: 'mEq/L', refLow: 3.5, refHigh: 5.0, flag: 'normal' },
  { canonical: 'Vitamin B12', value: 210, unit: 'pg/mL', refLow: 200, refHigh: 900, flag: 'borderline_low' },
  { canonical: 'Fasting Glucose', value: 94, unit: 'mg/dL', refLow: 70, refHigh: 99, flag: 'normal' },
  { canonical: 'ALT (SGPT)', value: 28, unit: 'U/L', refLow: 7, refHigh: 40, flag: 'normal' },
] as const;
export const MOCK_SUMMARY = { total: 14, normal: 11, slightlyOutside: 2, low: 1, critical: 0 };
export const MOCK_DOCTOR_QUESTIONS = [
  'My Vitamin D is low at 18 ng/mL — should I take a supplement, and what dose?',
  'My LDL is slightly above the range at 148 mg/dL — is this worth monitoring?',
  'My Vitamin B12 is at the low end — should I retest or start B12?',
];
