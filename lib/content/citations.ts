/**
 * lib/content/citations.ts — the recognised citation bodies (T4) and the drug
 * detection lists shared by verify-content and the Day-8 tests.
 *
 * TRUTH RULE T3: every number must name a real source. TRUTH RULE T4: use the
 * correct body per domain, never attribute a range to a body that doesn't cover
 * it. The four bodies added this session (RSSDI, NIN, FOGSI, ACOG) are marked.
 */

/**
 * Recognised citation bodies. A citation "resolves" if any approved token is a
 * substring of it (case-insensitive), so both the short form ("ADA") and the
 * spelled-out form ("American Diabetes Association (ADA)") pass.
 */
export const APPROVED_CITATION_BODIES: string[] = [
  // Day-5/7 bodies already in use across content.
  "WHO",
  "ADA",
  "ATA",
  "American Thyroid Association",
  "NCEP ATP III",
  "AHA/ACC",
  "AHA/CDC",
  "American Heart Association",
  "KDIGO",
  "CLSI",
  "ICMR",
  "Endocrine Society",
  "Lipid Association of India",
  "Indian Journal of Endocrinology and Metabolism",
  "Indian J Endocrinol Metab",
  "AACE",
  "AASLD",
  "American Association for the Study of Liver Diseases",
  "American Board of Internal Medicine",
  "American Society for Reproductive Medicine",
  "American Urological Association",
  "American College of Rheumatology",
  "ACR",
  "EULAR",
  "British Society for Haematology",
  "Diabetes Care",
  "ESC",
  "ESCMID",
  "European Association of Urology",
  "European Atherosclerosis Society",
  "European Heart Journal",
  "European Thyroid Association",
  "Fetal Medicine Foundation",
  "Growth Hormone Research Society",
  "ICSH",
  "IDSA",
  "IFCC",
  "Infectious Diseases Society of America",
  "Institute of Medicine",
  "INTERHEART",
  "ISSHP",
  "NACB",
  "NACO",
  "National Kidney Foundation",
  "NICE",
  "RCOG",
  "IADPSG",
  "DIPSI",
  // --- NEW THIS SESSION (Day 8) ---------------------------------------------
  "RSSDI", // Research Society for the Study of Diabetes in India
  "NIN", // National Institute of Nutrition, India
  "ICMR-NIN",
  "FOGSI", // Federation of Obstetric and Gynaecological Societies of India
  "ACOG", // American College of Obstetricians and Gynecologists
  // --- NEW THIS SESSION (Review Batch 1, Phase 3) --------------------------
  "NABL", // National Accreditation Board for Testing and Calibration Laboratories (India)
  "National Accreditation Board for Testing and Calibration Laboratories",
  "British Journal of Haematology",
  // --- NEW THIS SESSION (Content V2, Phase 4 — food composition) -------------
  "USDA FoodData Central", // United States Department of Agriculture nutrient database
  "USDA",
  "EFSA", // European Food Safety Authority
  "European Food Safety Authority",
  // --- FIXES2 Part B (tumour markers) — approved bodies (prompt 10.2) --------
  "AUA", // American Urological Association (abbrev.)
  "EAU", // European Association of Urology (abbrev.)
  "ACS", // American Cancer Society (factual/educational only, never prognostic)
  "American Cancer Society",
  "NCCN", // National Comprehensive Cancer Network (where publicly summarised)
  "SGO", // Society of Gynecologic Oncology
  "Society of Gynecologic Oncology",
  "CAP", // College of American Pathologists
  "College of American Pathologists",
  // --- FIXES5 Part B (tumour markers, prompt 7.2) ---------------------------
  "ASCO", // American Society of Clinical Oncology
  "American Society of Clinical Oncology",
  "NACB", // National Academy of Clinical Biochemistry
  "National Academy of Clinical Biochemistry",
  "ATA", // American Thyroid Association
  "American Thyroid Association",
  "AASLD", // American Association for the Study of Liver Diseases
  "American Association for the Study of Liver Diseases",
  "EASL", // European Association for the Study of the Liver
  "European Association for the Study of the Liver",
  "IMWG", // International Myeloma Working Group
  "International Myeloma Working Group",
  // --- NIGHT1B (ratio + insulin pages) -------------------------------------
  "Lipid Association of India", // LAI Consensus Statement IV
  "LAI",
  "University of Oxford (HOMA2)", // Oxford HOMA2 model
  "University of Oxford",
  // --- NIGHT23 Task 5-7 (coagulation panel) --------------------------------
  // StatPearls — peer-reviewed clinical reference (NCBI Bookshelf), used ONLY
  // for factual/educational coagulation explanations, never prognostically.
  // Consistent with the existing acceptance of peer-reviewed journals above
  // (British Journal of Haematology, Diabetes Care).
  "StatPearls",
  // --- Dec 2026 guide batch: patient references and peer-reviewed journals ----
  "Aliment Pharmacol Ther",
  "Am J Trop Med Hyg",
  "BMC Infect Dis",
  "BMC Res Notes",
  "Clin Chem Lab Med",
  "Clin Chim Acta",
  "Clin Lab",
  "Clin Liver Dis",
  "Crit Rev Clin Lab Sci",
  "Cureus",
  "East Afr Med J",
  "Indian J Pathol Microbiol",
  "Indian J Pediatr",
  "J Med Life",
  "JAMA Netw Open",
  "Lupus",
  "Medicine (Baltimore)",
  "MedlinePlus",
  "NHS",
  "NIDDK",
  "Nutr Metab Cardiovasc Dis",
  "PLoS Negl Trop Dis",
  "Pediatr Transplant",
  "Platelets",
  "Toxins",
];

const APPROVED_LOWER = APPROVED_CITATION_BODIES.map((b) => b.toLowerCase());

/** True if a source body resolves to one of the approved bodies. */
export function isApprovedBody(body: string): boolean {
  const b = body.toLowerCase();
  return APPROVED_LOWER.some((a) => b.includes(a) || a.includes(b));
}

/**
 * Body → domains it is permitted to govern (T4). Used by value-band + direction
 * tests so a body is never cited for a domain it doesn't cover (e.g. ATA for
 * lipids). Domains map to the parameter panel keys plus a few cross-cutting tags.
 */
export const BODY_DOMAINS: Record<string, string[]> = {
  ADA: ["diabetes"],
  RSSDI: ["diabetes"],
  "Diabetes Care": ["diabetes"],
  IADPSG: ["diabetes", "pregnancy"],
  DIPSI: ["diabetes", "pregnancy"],
  WHO: ["cbc", "iron", "vitamins", "diabetes", "pregnancy", "inflammation"],
  ATA: ["thyroid"],
  "American Thyroid Association": ["thyroid"],
  "European Thyroid Association": ["thyroid"],
  "NCEP ATP III": ["lipid"],
  "AHA/ACC": ["lipid", "cardiac"],
  "AHA/CDC": ["cardiac", "inflammation"],
  "American Heart Association": ["lipid", "cardiac"],
  "European Atherosclerosis Society": ["lipid"],
  "Lipid Association of India": ["lipid"],
  KDIGO: ["kidney"],
  "National Kidney Foundation": ["kidney"],
  "Endocrine Society": ["vitamins", "minerals", "hormones"],
  "Institute of Medicine": ["vitamins", "minerals"],
  ICMR: ["vitamins", "iron", "diabetes", "minerals", "cbc", "electrolytes"],
  // Food-composition bodies tabulate the nutrient content of foods, which
  // includes electrolytes (potassium, sodium) — so they legitimately cover the
  // electrolytes panel for FOOD-source citations.
  "ICMR-NIN": ["vitamins", "iron", "minerals", "electrolytes"],
  NIN: ["vitamins", "iron", "minerals", "electrolytes"],
  "USDA FoodData Central": ["vitamins", "iron", "minerals", "electrolytes"],
  USDA: ["vitamins", "iron", "minerals", "electrolytes"],
  EFSA: ["vitamins", "iron", "minerals", "electrolytes"],
  "European Food Safety Authority": ["vitamins", "iron", "minerals", "electrolytes"],
  CLSI: [
    "cbc",
    "lipid",
    "liver",
    "kidney",
    "thyroid",
    "diabetes",
    "vitamins",
    "minerals",
    "electrolytes",
    "iron",
    "cardiac",
    "inflammation",
    "urine",
    "hormones",
  ],
  AASLD: ["liver"],
  "American Association for the Study of Liver Diseases": ["liver"],
  "British Society for Haematology": ["cbc", "iron"],
  "British Journal of Haematology": ["cbc", "iron"],
  ICSH: ["cbc"],
  FOGSI: ["pregnancy"],
  ACOG: ["pregnancy"],
  RCOG: ["pregnancy"],
  ISSHP: ["pregnancy"],
  "Fetal Medicine Foundation": ["pregnancy"],
  // NIGHT23 Task 5-7 — StatPearls governs the coagulation panel only.
  StatPearls: ["coagulation"],
};

/**
 * Specific prescription drug generic names (diabetes / lipid / thyroid / gout).
 * T7: our content stops at "discuss with your doctor" — it never names a
 * medication. Word-boundary matched, so "Cystatin" is unaffected by "statin".
 */
export const BANNED_DRUG_NAMES: string[] = [
  // diabetes
  "metformin",
  "sitagliptin",
  "vildagliptin",
  "saxagliptin",
  "linagliptin",
  "teneligliptin",
  "glimepiride",
  "gliclazide",
  "glibenclamide",
  "glipizide",
  "pioglitazone",
  "empagliflozin",
  "dapagliflozin",
  "canagliflozin",
  "acarbose",
  "repaglinide",
  // lipid
  "atorvastatin",
  "rosuvastatin",
  "simvastatin",
  "pravastatin",
  "ezetimibe",
  "fenofibrate",
  "gemfibrozil",
  "bempedoic",
  // thyroid
  "levothyroxine",
  "carbimazole",
  "methimazole",
  "propylthiouracil",
  // gout / other
  "allopurinol",
  "febuxostat",
];

/**
 * Real Indian laboratory brand names. The synthetic dummy report and the format
 * guides (Phase 4/5) must never use a real lab's name or imply affiliation.
 */
export const BANNED_LAB_BRANDS: string[] = [
  "Dr Lal",
  "Dr. Lal",
  "Lal PathLabs",
  "Metropolis",
  "Thyrocare",
  "SRL",
  "Apollo",
  "Redcliffe",
  "Agilus",
  "Vijaya Diagnostic",
  "Suburban Diagnostics",
  "Neuberg",
  "PathKind",
  "Healthians",
  "Tata 1mg",
  "Max Lab",
];
