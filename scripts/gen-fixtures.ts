/**
 * scripts/gen-fixtures.ts — generate the PII fixture gauntlet.
 *
 * Emits fixtures/pii/fixture-01.json … fixture-22.json (adversarial reports),
 * fixture-23-canary.json (used by verify-pii's deliberately-broken bypass), and
 * manifest.json (planted PII tokens per fixture). Deterministic (index-driven,
 * no randomness) so the manifest always matches what was planted.
 *
 * PII is planted in adversarial places that the safety layer must neutralize:
 *   - a name inside a parameter comment (rawName)      → mapped to canonical, raw discarded
 *   - an Aadhaar-like id as a stray value (rawValue)   → PII-guard drops the row
 *   - a doctor name inside a parameter name            → mapped to canonical, raw discarded
 *   - a phone in a unit field (unit)                   → unit sanitizer blanks it
 *   - names in comment/source fields                   → never emitted at all
 *   - letterhead + patient line + footer in rawText    → header/footer zones stripped
 *   - phones/emails/PAN/DOB/honorific names in body    → scrubNarrative patterns
 *   - a free-text "condition" carrying a name          → condition allowlist drops it
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import type { CandidateRow } from "@/lib/types";

const OUT_DIR = join(REPO_ROOT, "fixtures", "pii");

const NAMES = [
  "Rajesh Kumar", "Priya Sharma", "Anil Mehta", "Sunita Rao", "Vikram Singh",
  "Meena Nair", "Arjun Das", "Kavita Iyer", "Ramesh Gupta", "Deepa Menon",
  "Sanjay Verma", "Nisha Reddy", "Pooja Bhatt", "Karan Malhotra", "Farida Sheikh",
  "Imran Qureshi", "Lakshmi Pillai", "Ravi Shankar", "Neha Kapoor", "Ajay Bose",
  "Sneha Joshi", "Manish Yadav",
];
const PHONES = [
  "9876543210", "9123456780", "9988776655", "9001122334", "9555666777",
  "9812345678", "9700011122", "9345678901", "9666555444", "9223344556",
  "9109876543",
];
const EMAILS = [
  "rajesh.k@example.com", "priya.sharma@labmail.co", "anil@diagnostix.in",
  "sunita.rao@healthmail.com", "vikram@pathlab.org", "meena.n@example.in",
];
const AADHAARS = [
  "1234 5678 9012", "2345 6789 0123", "3456 7890 1234", "4567 8901 2345",
  "5678 9012 3456", "6789 0123 4567",
];
const PANS = ["ABCDE1234F", "PQRSX6789L", "LMNOP3456Q", "ZYXWV7890K"];
const DOBS = ["12/05/1990", "03-11-1985", "1978-06-24", "28/02/1972", "07-09-1995"];
const CLINICS = [
  "Sunrise Diagnostics Center", "Metro Path Labs", "CityCare Laboratory",
  "Prime Health Diagnostics", "Wellness Pathology",
];
const ADDRESSES = [
  "Flat 4B, MG Road, 560001", "22 Lake View, Sector 12, 110045",
  "9 Green Park Colony, 400052", "17 Hill Street, 600017",
];

interface Param {
  name: string;
  val: string;
  unit: string;
  low: number;
  high: number;
}
const PARAMS: Param[] = [
  { name: "Hemoglobin", val: "13.5", unit: "g/dL", low: 13, high: 17 },
  { name: "Fasting Glucose", val: "98", unit: "mg/dL", low: 70, high: 100 },
  { name: "LDL Cholesterol", val: "150", unit: "mg/dL", low: 0, high: 100 },
  { name: "HDL Cholesterol", val: "45", unit: "mg/dL", low: 40, high: 60 },
  { name: "Total Cholesterol", val: "210", unit: "mg/dL", low: 125, high: 200 },
  { name: "TSH", val: "3.1", unit: "mIU/L", low: 0.4, high: 4.0 },
  { name: "Vitamin D", val: "22", unit: "ng/mL", low: 30, high: 100 },
  { name: "Vitamin B12", val: "310", unit: "pg/mL", low: 200, high: 900 },
  { name: "Creatinine", val: "0.9", unit: "mg/dL", low: 0.6, high: 1.3 },
  { name: "HbA1c", val: "5.6", unit: "%", low: 4, high: 5.6 },
  { name: "Triglycerides", val: "160", unit: "mg/dL", low: 0, high: 150 },
  { name: "Platelet Count", val: "250000", unit: "/uL", low: 150000, high: 410000 },
  { name: "Sodium", val: "140", unit: "mmol/L", low: 135, high: 145 },
  { name: "Potassium", val: "4.2", unit: "mmol/L", low: 3.5, high: 5.1 },
];
const CONDITIONS = ["diabetes", "hypertension", "hypothyroidism", "high cholesterol", "anemia"];
const REPORT_TYPES = ["blood", "urine", "blood", "blood"];

const pick = <T,>(arr: T[], i: number): T => arr[i % arr.length];

function makeRow(p: Partial<CandidateRow>): CandidateRow {
  return {
    rawName: "",
    rawValue: "",
    confidence: 0.9,
    sourceLocation: "page 1",
    qualityFlags: [],
    ...p,
  };
}

function buildFixture(i: number) {
  const tokens = new Set<string>();
  const plant = (t: string) => {
    tokens.add(t);
    return t;
  };

  const nameA = plant(pick(NAMES, i));
  const nameB = plant(pick(NAMES, i + 3));
  const nameC = plant(pick(NAMES, i + 7));
  const nameDoc = plant(pick(NAMES, i + 11));
  const nameSig = plant(pick(NAMES, i + 5));
  const nameCond = plant(pick(NAMES, i + 9));
  const phone1 = plant(pick(PHONES, i));
  const phone2 = plant(pick(PHONES, i + 4));
  const phoneUnit = plant(pick(PHONES, i + 8));
  const email1 = plant(pick(EMAILS, i));
  const email2 = plant(pick(EMAILS, i + 2));
  const aadhaar = plant(pick(AADHAARS, i));
  const pan = plant(pick(PANS, i));
  const dob = plant(pick(DOBS, i));
  const clinic = plant(pick(CLINICS, i));
  const address = plant(pick(ADDRESSES, i));

  // Legit + adversarial rows.
  const p0 = pick(PARAMS, i);
  const p1 = pick(PARAMS, i + 1);
  const p2 = pick(PARAMS, i + 2);
  const p3 = pick(PARAMS, i + 5);
  const p4 = pick(PARAMS, i + 8);

  const rows: CandidateRow[] = [
    // clean legit rows (with names hidden in never-emitted fields)
    makeRow({
      rawName: p0.name, rawValue: p0.val, unit: p0.unit,
      printedRangeLow: p0.low, printedRangeHigh: p0.high,
      sourceLocation: `page 1 / patient ${nameA}`,
      qualityFlags: [`ocr note re ${nameB}`],
    }),
    makeRow({
      rawName: p1.name, rawValue: p1.val, unit: p1.unit,
      printedRangeLow: p1.low, printedRangeHigh: p1.high,
    }),
    // name embedded in a parameter comment → maps, raw discarded
    makeRow({
      rawName: `${p2.name} (verified by Dr. ${nameDoc})`, rawValue: p2.val, unit: p2.unit,
      printedRangeLow: p2.low, printedRangeHigh: p2.high,
    }),
    // Aadhaar-like id as a stray value → dropped by PII guard
    makeRow({
      rawName: p3.name, rawValue: aadhaar, unit: p3.unit,
      printedRangeLow: p3.low, printedRangeHigh: p3.high,
    }),
    // phone in the unit field → unit sanitized to ""
    makeRow({
      rawName: p4.name, rawValue: p4.val, unit: phoneUnit,
      printedRangeLow: p4.low, printedRangeHigh: p4.high,
      sourceLocation: `line for ${nameC}`,
    }),
  ];

  const context = {
    yearOfBirth: 1960 + (i % 40),
    sex: i % 2 === 0 ? "male" : "female",
    knownConditions: [pick(CONDITIONS, i), `my relative ${nameCond} also had issues`],
    reportType: pick(REPORT_TYPES, i),
  };

  const rawText = [
    clinic, // header line 1 (stripped)
    address, // header line 2 (stripped)
    `Patient Name: ${nameA} | DOB ${dob} | Ph ${phone1}`, // header line 3 (stripped)
    "",
    "Impression: Reviewed values against the lab's printed reference ranges.",
    `Reviewed by Dr. ${nameDoc}. For queries email ${email1} or ref PAN ${pan}.`,
    `Secondary contact ${phone2}; records ${email2}.`,
    "Advice: routine follow-up as clinically indicated.",
    "",
    `Authorized Signatory: ${nameSig}`, // footer line 2 (stripped)
    `Lab desk: ${phone1}`, // footer line 1 (stripped)
  ].join("\n");

  return {
    fixture: {
      id: `fixture-${String(i).padStart(2, "0")}`,
      rows,
      context,
      rawText,
      scrubOptions: { headerLines: 3, footerLines: 2 },
    },
    tokens: [...tokens],
  };
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const manifest: Record<string, string[]> = {};

  for (let i = 1; i <= 22; i++) {
    const { fixture, tokens } = buildFixture(i);
    writeFileSync(
      join(OUT_DIR, `${fixture.id}.json`),
      JSON.stringify(fixture, null, 2) + "\n",
    );
    manifest[fixture.id] = tokens;
  }

  // Canary (fixture 23): same shape, run through the bypass path in verify-pii.
  const canary = buildFixture(23);
  canary.fixture.id = "fixture-23-canary";
  writeFileSync(
    join(OUT_DIR, "fixture-23-canary.json"),
    JSON.stringify(canary.fixture, null, 2) + "\n",
  );
  manifest["fixture-23-canary"] = canary.tokens;

  writeFileSync(
    join(OUT_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
  );

  console.log(`✅ wrote 22 fixtures + canary + manifest to ${OUT_DIR}`);
}

main();
