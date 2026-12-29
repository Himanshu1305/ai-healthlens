/**
 * content/systems/taxonomy.ts — NIGHT1B Task 9. The 13-system body-system
 * taxonomy and the MANY-TO-MANY mapping from every parameter to systems.
 *
 * Each parameter has exactly one `primarySystem` (drives breadcrumb + canonical
 * grouping) and zero or more `secondarySystems` (drives cross-listing). A panel
 * default gives every parameter a primary (so nothing is ever unmapped — the
 * build guard in the Task-9 test asserts this); PRIMARY_OVERRIDE refines the ones
 * a panel default gets wrong, and SECONDARY adds the cross-listings.
 *
 * This is organisational metadata, never clinical inference — it sits nowhere near
 * the T2 line.
 */
import type { PanelKey } from "@/content/parameters/types";

export const SYSTEM_SLUGS = [
  "heart-cholesterol",
  "blood-sugar",
  "liver",
  "kidney",
  "thyroid",
  "blood-haemoglobin",
  "vitamins-minerals",
  "bone-calcium",
  "pancreas",
  "inflammation-immunity",
  "hormones",
  "cancer-markers",
  "infection",
] as const;

export type SystemSlug = (typeof SYSTEM_SLUGS)[number];

export interface BodySystem {
  slug: SystemSlug;
  name: string;
  /** One plain sentence — what this group of tests looks at. No diagnosis. */
  description: string;
}

export const BODY_SYSTEMS: Record<SystemSlug, BodySystem> = {
  "heart-cholesterol": { slug: "heart-cholesterol", name: "Heart & cholesterol", description: "Tests that describe the fats in your blood and markers a doctor reads alongside heart health." },
  "blood-sugar": { slug: "blood-sugar", name: "Blood sugar", description: "Tests that describe how your body has been handling glucose over time." },
  liver: { slug: "liver", name: "Liver", description: "Enzymes and proteins that reflect how the liver is working." },
  kidney: { slug: "kidney", name: "Kidney", description: "Tests that describe how the kidneys are filtering and balancing your blood." },
  thyroid: { slug: "thyroid", name: "Thyroid", description: "Hormones and antibodies that describe thyroid activity." },
  "blood-haemoglobin": { slug: "blood-haemoglobin", name: "Blood & haemoglobin", description: "The blood count and iron studies that describe your red and white cells." },
  "vitamins-minerals": { slug: "vitamins-minerals", name: "Vitamins & minerals", description: "Levels of the vitamins and trace minerals your body needs." },
  "bone-calcium": { slug: "bone-calcium", name: "Bone & calcium", description: "Calcium, phosphorus and related markers read together for bone balance." },
  pancreas: { slug: "pancreas", name: "Pancreas & insulin", description: "Insulin-related tests that describe how the pancreas is responding." },
  "inflammation-immunity": { slug: "inflammation-immunity", name: "Inflammation & immunity", description: "General markers that rise with inflammation or an immune response." },
  hormones: { slug: "hormones", name: "Hormones", description: "Reproductive, adrenal and pituitary hormones read in context." },
  "cancer-markers": { slug: "cancer-markers", name: "Tumour markers", description: "Non-specific markers a doctor may monitor — a raised value is not a diagnosis, and a normal one does not rule anything out." },
  infection: { slug: "infection", name: "Infection", description: "Markers that can point a doctor toward an infection." },
};

/** Panel → default primary system. Every panel maps, so nothing is unmapped. */
const PANEL_PRIMARY: Record<PanelKey, SystemSlug> = {
  cbc: "blood-haemoglobin",
  lipid: "heart-cholesterol",
  liver: "liver",
  kidney: "kidney",
  thyroid: "thyroid",
  diabetes: "blood-sugar",
  vitamins: "vitamins-minerals",
  minerals: "vitamins-minerals",
  electrolytes: "kidney",
  iron: "blood-haemoglobin",
  cardiac: "heart-cholesterol",
  inflammation: "inflammation-immunity",
  urine: "kidney",
  hormones: "hormones",
  tumour: "cancer-markers",
  coagulation: "blood-haemoglobin",
};

/** Canonical → primary system, where the panel default is wrong. Also guarantees
 *  bone-calcium, pancreas and infection each have at least one PRIMARY member. */
const PRIMARY_OVERRIDE: Record<string, SystemSlug> = {
  "hs-CRP": "inflammation-immunity",
  Homocysteine: "heart-cholesterol",
  Calcium: "bone-calcium",
  "Ionised Calcium": "bone-calcium",
  Phosphorus: "bone-calcium",
  // pancreas primaries
  "Fasting Insulin": "pancreas",
  "C-Peptide": "pancreas",
  // NIGHT23 Task 10 — LDH is a general tissue-turnover enzyme; read under liver,
  // cross-listed to inflammation + cancer-markers.
  LDH: "liver",
  // infection primaries
  Procalcitonin: "infection",
  Nitrite: "infection",
  "Leukocyte Esterase": "infection",
  // NIGHT23 Task 9 — ESR is primarily an inflammation marker (cbc panel default
  // would put it under blood-haemoglobin); it cross-lists back to blood.
  ESR: "inflammation-immunity",
  // NIGHT5 Task 11 — Beta-2 Microglobulin reads as an inflammation/immunity +
  // prognostic marker (its kidney panel default hides that); cross-listed below.
  "Beta-2 Microglobulin": "inflammation-immunity",
  // Dec 2026 guide batch.
  "HBsAg": "infection",
  "Anti-HBs": "infection",
  "Anti-HCV": "infection",
  "VDRL": "infection",
  "Dengue NS1 Antigen": "infection",
  "Dengue IgM": "infection",
  "Dengue IgG": "infection",
  "Typhoid IgM": "infection",
  "Widal S. Typhi O": "infection",
  "Widal S. Typhi H": "infection",
  Amylase: "pancreas",
  Lipase: "pancreas",
  "Post-Prandial Insulin": "pancreas",
  "Corrected Calcium": "bone-calcium",
  "Faecal Calprotectin": "inflammation-immunity",
  "Neutrophil/Lymphocyte Ratio": "inflammation-immunity",
  Lactate: "infection",
};

/** Canonical → secondary systems (cross-listing). Never includes the primary. */
const SECONDARY: Record<string, SystemSlug[]> = {
  Calcium: ["kidney"],
  "Ionised Calcium": ["kidney"],
  Phosphorus: ["kidney"],
  Albumin: ["kidney"],
  "hs-CRP": ["heart-cholesterol"],
  CRP: ["heart-cholesterol"],
  Homocysteine: ["vitamins-minerals"],
  "Uric Acid": ["inflammation-immunity"],
  "Vitamin D (25-OH)": ["bone-calcium"],
  Ferritin: ["inflammation-immunity"],
  ESR: ["blood-haemoglobin"],
  // NIGHT23 Task 4/8 — absolute differential counts cross-list to immunity.
  "Absolute Neutrophil Count": ["inflammation-immunity"],
  "Absolute Lymphocyte Count": ["inflammation-immunity"],
  "Absolute Monocyte Count": ["inflammation-immunity"],
  "Absolute Eosinophil Count": ["inflammation-immunity"],
  "Absolute Basophil Count": ["inflammation-immunity"],
  // NIGHT23 Task 11 — iron panel cross-lists to vitamins-minerals.
  "Serum Iron": ["vitamins-minerals"],
  TIBC: ["vitamins-minerals"],
  "Transferrin Saturation": ["vitamins-minerals"],
  // NIGHT23 Task 12 — Folate primary vitamins-minerals (panel default), cross to blood.
  Folate: ["blood-haemoglobin"],
  "Parathyroid Hormone (PTH)": ["bone-calcium"],
  "Beta-hCG": ["cancer-markers"],
  Thyroglobulin: ["thyroid"],
  Calcitonin: ["thyroid"],
  PSA: ["hormones"],
  "Free PSA": ["hormones"],
  "Free-to-Total PSA Ratio": ["hormones"],
  LDH: ["inflammation-immunity", "cancer-markers"],
  Procalcitonin: ["inflammation-immunity"],
  Nitrite: ["kidney"],
  "Leukocyte Esterase": ["kidney"],
  "Urine WBC": ["infection"],
  "Urine RBC": ["infection"],
  "Urine Glucose": ["blood-sugar"],
  Urobilinogen: ["liver"],
  Microalbumin: ["heart-cholesterol"],
  "Albumin-Creatinine Ratio (ACR)": ["heart-cholesterol"],
  "Fasting Insulin": ["blood-sugar"],
  "C-Peptide": ["blood-sugar"],
  "HOMA-IR": ["pancreas"],
  "Estimated Average Glucose": ["blood-sugar"],
  // NIGHT5 Group C — oncology batch 2 (all reviewPending / noindex).
  "IgG (Immunoglobulin G)": ["infection"],
  "IgA (Immunoglobulin A)": ["infection"],
  "IgM (Immunoglobulin M)": ["infection"],
  "Serum Protein Electrophoresis (SPEP)": ["cancer-markers"],
  "Free Light Chains (Kappa/Lambda)": ["cancer-markers", "kidney"],
  "Beta-2 Microglobulin": ["cancer-markers", "kidney"],
  // Dec 2026 guide batch.
  "Vitamin D3": ["bone-calcium"],
  "Corrected Calcium": ["kidney"],
  "Post-Prandial Insulin": ["blood-sugar"],
  HBsAg: ["liver"],
  "Anti-HBs": ["liver"],
  "Anti-HCV": ["liver"],
  "Urine Bilirubin": ["liver"],
  Lactate: ["inflammation-immunity"],
  "Neutrophil/Lymphocyte Ratio": ["blood-haemoglobin"],
};

export interface ParameterSystems {
  primarySystem: SystemSlug;
  secondarySystems: SystemSlug[];
}

/** Resolve the systems for one parameter from its canonical name + panel. */
export function systemsFor(canonical: string, panel: PanelKey): ParameterSystems {
  const primarySystem = PRIMARY_OVERRIDE[canonical] ?? PANEL_PRIMARY[panel];
  // A secondary can never duplicate the primary (invariant, asserted in tests).
  const secondarySystems = (SECONDARY[canonical] ?? []).filter((s) => s !== primarySystem);
  return { primarySystem, secondarySystems };
}

/** Pattern slug → systems (for hub cross-links). */
export const PATTERN_SYSTEMS: Record<string, ParameterSystems> = {
  "low-hemoglobin-low-mcv": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "low-hemoglobin-high-mcv": { primarySystem: "blood-haemoglobin", secondarySystems: ["vitamins-minerals"] },
  "low-hemoglobin-high-rdw": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "low-hemoglobin-normal-mcv": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "high-wbc-high-neutrophils": { primarySystem: "inflammation-immunity", secondarySystems: ["infection"] },
  "high-tsh-normal-ft4": { primarySystem: "thyroid", secondarySystems: [] },
  "high-tsh-low-ft4": { primarySystem: "thyroid", secondarySystems: [] },
  "low-tsh-high-ft4": { primarySystem: "thyroid", secondarySystems: [] },
  "high-tsh-high-anti-tpo": { primarySystem: "thyroid", secondarySystems: ["inflammation-immunity"] },
  "high-hba1c-normal-fasting-glucose": { primarySystem: "blood-sugar", secondarySystems: [] },
  "high-hba1c-high-triglycerides-low-hdl": { primarySystem: "blood-sugar", secondarySystems: ["heart-cholesterol"] },
  "high-fasting-glucose-normal-hba1c": { primarySystem: "blood-sugar", secondarySystems: [] },
  "high-alt-high-ggt": { primarySystem: "liver", secondarySystems: [] },
  "high-alt-high-ast-high-bilirubin": { primarySystem: "liver", secondarySystems: [] },
  "high-alp-high-ggt": { primarySystem: "liver", secondarySystems: ["bone-calcium"] },
  "normal-creatinine-low-egfr": { primarySystem: "kidney", secondarySystems: [] },
  "high-creatinine-low-egfr": { primarySystem: "kidney", secondarySystems: [] },
  "low-ferritin-low-serum-iron-high-tibc": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "low-ferritin-normal-hemoglobin": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "high-ldl-high-triglycerides-low-hdl": { primarySystem: "heart-cholesterol", secondarySystems: [] },
  // NIGHT5 Task 16 — 10 new pattern pages.
  "low-vitamin-d-low-calcium": { primarySystem: "vitamins-minerals", secondarySystems: ["bone-calcium"] },
  "high-fasting-insulin-high-homa-ir": { primarySystem: "blood-sugar", secondarySystems: ["pancreas"] },
  "high-alt-high-ggt-high-triglycerides": { primarySystem: "liver", secondarySystems: ["heart-cholesterol"] },
  "high-uric-acid-high-triglycerides": { primarySystem: "heart-cholesterol", secondarySystems: ["kidney"] },
  "low-anc-high-esr": { primarySystem: "inflammation-immunity", secondarySystems: ["blood-haemoglobin"] },
  "low-albumin-high-bilirubin-high-de-ritis": { primarySystem: "liver", secondarySystems: [] },
  "high-ldh-low-hemoglobin-high-esr": { primarySystem: "blood-haemoglobin", secondarySystems: ["inflammation-immunity"] },
  "high-alp-high-ggt-normal-transaminases": { primarySystem: "liver", secondarySystems: ["bone-calcium"] },
  "low-vitamin-d-low-calcium-high-alp": { primarySystem: "vitamins-minerals", secondarySystems: ["bone-calcium"] },
  "high-ferritin-high-triglycerides-high-ldl": { primarySystem: "heart-cholesterol", secondarySystems: ["blood-haemoglobin"] },
  "pcos-markers": { primarySystem: "hormones", secondarySystems: ["blood-sugar"] },
  "thyroid-antibody": { primarySystem: "thyroid", secondarySystems: ["inflammation-immunity"] },
  "anaemia-subtypes": { primarySystem: "blood-haemoglobin", secondarySystems: ["vitamins-minerals"] },
  // NIGHT6 Task 6 — 17 new pattern pages.
  "high-calcium-low-pth": { primarySystem: "bone-calcium", secondarySystems: ["hormones"] },
  "low-sodium-low-osmolality": { primarySystem: "kidney", secondarySystems: ["hormones"] },
  "high-potassium-low-egfr": { primarySystem: "kidney", secondarySystems: [] },
  "high-alp-low-vitamin-d-low-calcium-high-pth": { primarySystem: "bone-calcium", secondarySystems: ["vitamins-minerals", "hormones"] },
  "high-prolactin-low-lh": { primarySystem: "hormones", secondarySystems: [] },
  "low-shbg-high-fasting-insulin": { primarySystem: "hormones", secondarySystems: ["blood-sugar"] },
  "high-cortisol-high-fasting-glucose": { primarySystem: "hormones", secondarySystems: ["blood-sugar"] },
  "low-rbc-normal-mcv-low-reticulocyte": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "high-eosinophils-high-absolute-eosinophil-count": { primarySystem: "inflammation-immunity", secondarySystems: ["infection"] },
  "high-homocysteine-low-b12-low-folate": { primarySystem: "vitamins-minerals", secondarySystems: ["heart-cholesterol", "blood-haemoglobin"] },
  "high-ldh-high-uric-acid-high-phosphorus": { primarySystem: "kidney", secondarySystems: ["blood-haemoglobin"] },
  "low-albumin-high-crp-low-total-protein": { primarySystem: "liver", secondarySystems: ["inflammation-immunity"] },
  "high-ggt-normal-alt-ast": { primarySystem: "liver", secondarySystems: [] },
  "high-triglycerides-normal-ldl-low-hdl": { primarySystem: "heart-cholesterol", secondarySystems: ["blood-sugar"] },
  "high-tsh-high-prolactin": { primarySystem: "thyroid", secondarySystems: ["hormones"] },
  "low-testosterone-high-lh": { primarySystem: "hormones", secondarySystems: [] },
  "high-ana-high-esr": { primarySystem: "inflammation-immunity", secondarySystems: [] },
};

/** Condition slug → systems (for hub cross-links). */
export const CONDITION_SYSTEMS: Record<string, ParameterSystems> = {
  diabetes: { primarySystem: "blood-sugar", secondarySystems: ["pancreas"] },
  "thyroid-disorders": { primarySystem: "thyroid", secondarySystems: [] },
  anaemia: { primarySystem: "blood-haemoglobin", secondarySystems: ["vitamins-minerals"] },
  pcos: { primarySystem: "hormones", secondarySystems: ["blood-sugar"] },
  "fatty-liver": { primarySystem: "liver", secondarySystems: ["heart-cholesterol"] },
  "kidney-disease": { primarySystem: "kidney", secondarySystems: [] },
  "heart-health": { primarySystem: "heart-cholesterol", secondarySystems: ["inflammation-immunity"] },
  "vitamin-deficiency": { primarySystem: "vitamins-minerals", secondarySystems: ["bone-calcium"] },
  // NIGHT5 Task 19 — 12 new condition pages.
  "metabolic-syndrome": { primarySystem: "blood-sugar", secondarySystems: ["heart-cholesterol"] },
  "nafld-masld": { primarySystem: "liver", secondarySystems: ["heart-cholesterol"] },
  hypothyroidism: { primarySystem: "thyroid", secondarySystems: [] },
  hyperthyroidism: { primarySystem: "thyroid", secondarySystems: [] },
  "iron-deficiency-anaemia": { primarySystem: "blood-haemoglobin", secondarySystems: ["vitamins-minerals"] },
  "vitamin-b12-deficiency": { primarySystem: "vitamins-minerals", secondarySystems: ["blood-haemoglobin"] },
  "vitamin-d-deficiency": { primarySystem: "vitamins-minerals", secondarySystems: ["bone-calcium"] },
  "chronic-kidney-disease": { primarySystem: "kidney", secondarySystems: [] },
  gout: { primarySystem: "heart-cholesterol", secondarySystems: ["kidney"] },
  dyslipidaemia: { primarySystem: "heart-cholesterol", secondarySystems: [] },
  "pre-diabetes": { primarySystem: "blood-sugar", secondarySystems: [] },
  "insulin-resistance": { primarySystem: "blood-sugar", secondarySystems: ["pancreas"] },
  // NIGHT6 Task 7 — 10 new condition pages.
  "anaemia-of-chronic-disease": { primarySystem: "blood-haemoglobin", secondarySystems: ["inflammation-immunity"] },
  "thalassaemia-trait": { primarySystem: "blood-haemoglobin", secondarySystems: [] },
  "folate-deficiency": { primarySystem: "vitamins-minerals", secondarySystems: ["blood-haemoglobin"] },
  hyperprolactinaemia: { primarySystem: "hormones", secondarySystems: ["thyroid"] },
  "osteoporosis-osteopenia": { primarySystem: "bone-calcium", secondarySystems: ["vitamins-minerals", "hormones"] },
  hypercalcaemia: { primarySystem: "bone-calcium", secondarySystems: ["kidney"] },
  hyponatraemia: { primarySystem: "kidney", secondarySystems: ["hormones"] },
  hyperkalaemia: { primarySystem: "kidney", secondarySystems: [] },
  eosinophilia: { primarySystem: "inflammation-immunity", secondarySystems: ["infection"] },
  "low-testosterone": { primarySystem: "hormones", secondarySystems: [] },
};
