/**
 * scripts/seed-dictionary.ts — seed the parameter dictionary.
 *
 * 10 real parameters, each with a genuine canonical unit and 3–5 real-world
 * synonyms. The full ~150-parameter set (with cited reference ranges) lands in a
 * later phase; this is the upsert structure + a verified starter set.
 *
 *   npm run seed:dictionary
 */
import postgres from "postgres";
import { loadDevVars, requireEnv } from "./_env";

loadDevVars();
const DB_URL = requireEnv("SUPABASE_DB_URL");

interface SeedParam {
  canonical_name: string;
  display_name: string;
  display_name_hi?: string;
  category: string;
  canonical_unit: string;
  loinc_code?: string;
  synonyms: string[];
}

const PARAMS: SeedParam[] = [
  {
    canonical_name: "hemoglobin",
    display_name: "Hemoglobin",
    display_name_hi: "हीमोग्लोबिन",
    category: "hematology",
    canonical_unit: "g/dL",
    loinc_code: "718-7",
    synonyms: ["Hb", "Hgb", "HGB", "Haemoglobin"],
  },
  {
    canonical_name: "hba1c",
    display_name: "HbA1c",
    display_name_hi: "एचबीए1सी",
    category: "diabetes",
    canonical_unit: "%",
    loinc_code: "4548-4",
    synonyms: [
      "Glycated Hemoglobin",
      "Glycosylated Hemoglobin",
      "A1c",
      "Hemoglobin A1c",
    ],
  },
  {
    canonical_name: "ldl_cholesterol",
    display_name: "LDL Cholesterol",
    category: "lipids",
    canonical_unit: "mg/dL",
    loinc_code: "2089-1",
    synonyms: ["LDL", "LDL-C", "Low Density Lipoprotein", "Bad Cholesterol"],
  },
  {
    canonical_name: "hdl_cholesterol",
    display_name: "HDL Cholesterol",
    category: "lipids",
    canonical_unit: "mg/dL",
    loinc_code: "2085-9",
    synonyms: ["HDL", "HDL-C", "High Density Lipoprotein", "Good Cholesterol"],
  },
  {
    canonical_name: "total_cholesterol",
    display_name: "Total Cholesterol",
    category: "lipids",
    canonical_unit: "mg/dL",
    loinc_code: "2093-3",
    synonyms: ["Cholesterol Total", "Serum Cholesterol", "Cholesterol", "TC"],
  },
  {
    canonical_name: "tsh",
    display_name: "TSH",
    category: "thyroid",
    canonical_unit: "mIU/L",
    loinc_code: "3016-3",
    synonyms: [
      "Thyroid Stimulating Hormone",
      "Thyrotropin",
      "TSH 3rd Generation",
    ],
  },
  {
    canonical_name: "vitamin_d",
    display_name: "Vitamin D (25-OH)",
    category: "vitamins",
    canonical_unit: "ng/mL",
    loinc_code: "1989-3",
    synonyms: [
      "25-Hydroxyvitamin D",
      "25-OH Vitamin D",
      "Vitamin D 25 Hydroxy",
      "Calcidiol",
    ],
  },
  {
    canonical_name: "vitamin_b12",
    display_name: "Vitamin B12",
    category: "vitamins",
    canonical_unit: "pg/mL",
    loinc_code: "2132-9",
    synonyms: ["Cobalamin", "Cyanocobalamin", "B12", "Vit B12"],
  },
  {
    canonical_name: "creatinine",
    display_name: "Creatinine",
    category: "renal",
    canonical_unit: "mg/dL",
    loinc_code: "2160-0",
    synonyms: ["Serum Creatinine", "Creat", "Creatinine Serum"],
  },
  {
    canonical_name: "fasting_glucose",
    display_name: "Fasting Glucose",
    category: "diabetes",
    canonical_unit: "mg/dL",
    loinc_code: "1558-6",
    synonyms: [
      "Fasting Blood Sugar",
      "FBS",
      "Fasting Plasma Glucose",
      "Glucose Fasting",
    ],
  },
];

async function main() {
  const sql = postgres(DB_URL, { max: 1, ssl: "require", onnotice: () => {} });
  try {
    let paramCount = 0;
    let synCount = 0;

    for (const p of PARAMS) {
      const [row] = await sql`
        insert into public.parameters
          (canonical_name, display_name, display_name_hi, category,
           canonical_unit, loinc_code, verified)
        values
          (${p.canonical_name}, ${p.display_name}, ${p.display_name_hi ?? null},
           ${p.category}, ${p.canonical_unit}, ${p.loinc_code ?? null}, true)
        on conflict (canonical_name) do update set
          display_name    = excluded.display_name,
          display_name_hi = excluded.display_name_hi,
          category        = excluded.category,
          canonical_unit  = excluded.canonical_unit,
          loinc_code      = excluded.loinc_code,
          verified        = true
        returning id
      `;
      paramCount++;

      for (const syn of p.synonyms) {
        await sql`
          insert into public.parameter_synonyms (parameter_id, synonym, source_lab)
          values (${row.id}, ${syn}, 'generic')
          on conflict (parameter_id, synonym, source_lab) do nothing
        `;
        synCount++;
      }
    }

    console.log(
      `✅ seeded ${paramCount} parameters, ${synCount} synonyms (upsert)`,
    );
  } catch (err) {
    console.error("❌ seed failed:", (err as Error).message);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

main();
