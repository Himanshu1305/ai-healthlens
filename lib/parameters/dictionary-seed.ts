/**
 * lib/parameters/dictionary-seed.ts — the parameter dictionary seed, DERIVED from
 * the site's own parameter content so the DB dictionary and the parameter pages
 * are one source of truth.
 *
 * Why this exists (BUG 3): the failing report printed 32 parameters, 24 of which
 * did not match the dictionary even though every one has a parameter page on the
 * site. The cause was a starter dictionary of only 10 parameters. Seeding every
 * content parameter (with its `aka` synonyms) plus the raw names Indian labs
 * actually print closes that gap.
 *
 * canonicalize matches on the normalised canonical_name + display_name + synonyms,
 * so adding a printed variant as a synonym is all that is needed for a match.
 */
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { slugifyParameter } from "@/lib/parameters/catalog";

export interface DictionarySeedParam {
  canonical_name: string;
  display_name: string;
  category: string;
  canonical_unit: string | null;
  synonyms: string[];
}

/**
 * Preserve the canonical_name of the originally-seeded 10 parameters so a
 * re-seed UPSERTS (on conflict canonical_name) the same rows — keeping their ids
 * stable for existing reference_ranges / unit_conversions / report_parameters —
 * instead of creating duplicates. All other params derive a snake_case name.
 */
const CANONICAL_NAME_OVERRIDE: Record<string, string> = {
  Hemoglobin: "hemoglobin",
  HbA1c: "hba1c",
  "LDL Cholesterol": "ldl_cholesterol",
  "HDL Cholesterol": "hdl_cholesterol",
  "Total Cholesterol": "total_cholesterol",
  TSH: "tsh",
  "Vitamin D (25-OH)": "vitamin_d",
  "Vitamin B12": "vitamin_b12",
  Creatinine: "creatinine",
  "Fasting Glucose": "fasting_glucose",
};

export function canonicalNameFor(canonical: string): string {
  return CANONICAL_NAME_OVERRIDE[canonical] ?? slugifyParameter(canonical).replace(/-/g, "_");
}

/**
 * Raw names Indian labs actually print, beyond the content `aka` lists. Keyed by
 * the content canonical. Every mapping is clinically correct (verified against the
 * canonical parameter, not guessed).
 */
const EXTRA_SYNONYMS: Record<string, string[]> = {
  RBC: ["RBC Count", "RBC COUNT", "Total RBC Count"],
  WBC: ["Total Leucocyte Count", "TLC", "Leucocyte Count", "Total WBC Count"],
  "HDL Cholesterol": ["Cholesterol - HDL", "Cholesterol HDL", "HDL - Cholesterol"],
  "LDL Cholesterol": ["Cholesterol - LDL", "Cholesterol LDL", "LDL - Cholesterol"],
  "VLDL Cholesterol": ["Cholesterol VLDL", "Cholesterol - VLDL"],
  "Total Cholesterol": ["Cholesterol - Total"],
  Calcium: ["Calcium - Serum", "Serum Calcium", "Calcium Total"],
  Creatinine: ["Creatinine - Serum", "Serum Creatinine", "Creatinine Serum"],
  MPV: ["Mean Platelet Volume"],
  "Hematocrit (PCV)": ["Hematocrit"],
  RDW: ["RDW CV"],
  "Absolute Neutrophil Count": ["ANC"],
  "Absolute Lymphocyte Count": ["ALC"],
  HbA1c: ["Hemoglobin A1c", "HbA1C", "Glycated Hemoglobin", "Glycosylated Hemoglobin"],
  "Vitamin B12": ["Vit B12"],
};

/**
 * Absolute differential counts Indian CBC reports print that have NO parameter
 * page yet. Seeded DB-only so they FLAG correctly (the printed range + Phase 1),
 * just without enrichment (no direction chip / "Learn about" link). Deliberately
 * no thin content pages — see PROJECT_CONTEXT open item.
 */
export const PAGELESS_EXTRA_PARAMS: DictionarySeedParam[] = [
  {
    canonical_name: "absolute_monocyte_count",
    display_name: "Absolute Monocyte Count",
    category: "cbc",
    canonical_unit: "/µL",
    synonyms: ["AMC", "Monocyte Absolute"],
  },
  {
    canonical_name: "absolute_eosinophil_count",
    display_name: "Absolute Eosinophil Count",
    category: "cbc",
    canonical_unit: "/µL",
    synonyms: ["AEC", "Eosinophil Absolute"],
  },
  {
    canonical_name: "absolute_basophil_count",
    display_name: "Absolute Basophil Count",
    category: "cbc",
    canonical_unit: "/µL",
    synonyms: ["ABC", "Basophil Absolute"],
  },
];

/** Normalise the way canonicalize does, for uniqueness bookkeeping. */
function normSyn(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function buildSeed(): DictionarySeedParam[] {
  const out: DictionarySeedParam[] = [];
  // Globally-claimed synonym keys. A synonym that would resolve to two different
  // canonicals (e.g. "TG" = Triglycerides AND Thyroglobulin) is kept ONLY for the
  // first param that claims it — matching canonicalize's own first-wins ladder and
  // guaranteeing every synonym maps to exactly one canonical.
  const claimed = new Set<string>();
  // Also reserve every canonical/display name so a synonym can never shadow a
  // different parameter's own name.
  for (const p of PARAMETER_PAGES) {
    claimed.add(normSyn(p.canonical));
    claimed.add(normSyn(canonicalNameFor(p.canonical)));
  }
  for (const p of PAGELESS_EXTRA_PARAMS) {
    claimed.add(normSyn(p.display_name));
    claimed.add(normSyn(p.canonical_name));
  }

  const push = (
    canonical_name: string,
    display_name: string,
    category: string,
    canonical_unit: string | null,
    rawSyns: string[],
  ) => {
    const synonyms: string[] = [];
    for (const s of rawSyns) {
      const key = normSyn(s);
      if (!key || claimed.has(key)) continue;
      claimed.add(key);
      synonyms.push(s.trim());
    }
    out.push({ canonical_name, display_name, category, canonical_unit, synonyms });
  };

  for (const p of PARAMETER_PAGES) {
    push(
      canonicalNameFor(p.canonical),
      p.canonical,
      p.panel,
      p.unit || null,
      [...(p.alsoKnownAs ?? []), ...(EXTRA_SYNONYMS[p.canonical] ?? [])],
    );
  }
  for (const p of PAGELESS_EXTRA_PARAMS) {
    push(p.canonical_name, p.display_name, p.category, p.canonical_unit, p.synonyms);
  }
  return out;
}

export const DICTIONARY_SEED: DictionarySeedParam[] = buildSeed();
