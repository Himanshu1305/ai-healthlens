/**
 * content/home/orbit.ts — the homepage "health in orbit" hero data.
 *
 * Seven health topics, each with the lab markers that are commonly read together
 * for it. This file holds the language-free facts (order, sample values, flags,
 * colours); every word shown lives in content/home/i18n/<lang>.ts, keyed by topic
 * key and marker slug. Every value here is an illustrative SAMPLE (labelled "Sample" in the UI),
 * never a user's result. Flags are relative to a sample lab range only. Copy stays
 * educational: what a marker measures and a question to bring to a doctor — no
 * risk scores, no diagnosis, no treatment advice.
 *
 * Every `slug` must be a real parameter page (guarded by tests/homepage-orbit.test.ts).
 */
export type MarkerFlag = "Low" | "High" | "Borderline" | "Normal";

export interface OrbitMarker {
  slug: string;
  /** Sample value + unit in US/conventional units. */
  us: [string, string];
  /** The same sample value converted to SI units. */
  si: [string, string];
  flag: MarkerFlag;
}

export interface OrbitTopic {
  key: "heart" | "diabetes" | "kidney" | "liver" | "thyroid" | "anaemia" | "bones";
  /** Body-system page this topic links to (content/systems/taxonomy.ts). */
  system: string;
  color: string;
  markers: OrbitMarker[];
}

export const ORBIT_TOPICS: OrbitTopic[] = [
  {
    key: "heart", system: "heart-cholesterol", color: "#c2554a",
    markers: [
      { slug: "ldl-cholesterol", us: ["132", "mg/dL"], si: ["3.4", "mmol/L"], flag: "High" },
      { slug: "hdl-cholesterol", us: ["48", "mg/dL"], si: ["1.2", "mmol/L"], flag: "Normal" },
      { slug: "triglycerides", us: ["180", "mg/dL"], si: ["2.0", "mmol/L"], flag: "High" },
      { slug: "non-hdl-cholesterol", us: ["162", "mg/dL"], si: ["4.2", "mmol/L"], flag: "Borderline" },
      { slug: "hs-crp", us: ["2.4", "mg/L"], si: ["2.4", "mg/L"], flag: "Borderline" },
      { slug: "hba1c", us: ["6.1", "%"], si: ["43", "mmol/mol"], flag: "Borderline" },
      { slug: "lipoprotein-a", us: ["25", "mg/dL"], si: ["25", "mg/dL"], flag: "Normal" },
    ],
  },
  {
    key: "diabetes", system: "blood-sugar", color: "#d9762f",
    markers: [
      { slug: "hba1c", us: ["6.1", "%"], si: ["43", "mmol/mol"], flag: "Borderline" },
      { slug: "fasting-glucose", us: ["108", "mg/dL"], si: ["6.0", "mmol/L"], flag: "Borderline" },
      { slug: "fasting-insulin", us: ["14", "µIU/mL"], si: ["97", "pmol/L"], flag: "Normal" },
      { slug: "homa-ir", us: ["3.7", "score"], si: ["3.7", "score"], flag: "Borderline" },
      { slug: "triglycerides", us: ["180", "mg/dL"], si: ["2.0", "mmol/L"], flag: "High" },
      { slug: "albumin-creatinine-ratio-acr", us: ["18", "mg/g"], si: ["2.0", "mg/mmol"], flag: "Normal" },
    ],
  },
  {
    key: "kidney", system: "kidney", color: "#3878aa",
    markers: [
      { slug: "creatinine", us: ["0.9", "mg/dL"], si: ["80", "µmol/L"], flag: "Normal" },
      { slug: "egfr", us: ["92", "mL/min"], si: ["92", "mL/min"], flag: "Normal" },
      { slug: "urea", us: ["16", "mg/dL"], si: ["5.7", "mmol/L"], flag: "Normal" },
      { slug: "uric-acid", us: ["7.4", "mg/dL"], si: ["440", "µmol/L"], flag: "High" },
      { slug: "albumin-creatinine-ratio-acr", us: ["18", "mg/g"], si: ["2.0", "mg/mmol"], flag: "Normal" },
      { slug: "potassium", us: ["4.4", "mmol/L"], si: ["4.4", "mmol/L"], flag: "Normal" },
    ],
  },
  {
    key: "liver", system: "liver", color: "#9c5530",
    markers: [
      { slug: "alt-sgpt", us: ["52", "U/L"], si: ["52", "U/L"], flag: "High" },
      { slug: "ast-sgot", us: ["38", "U/L"], si: ["38", "U/L"], flag: "Normal" },
      { slug: "ggt", us: ["60", "U/L"], si: ["60", "U/L"], flag: "High" },
      { slug: "alkaline-phosphatase-alp", us: ["90", "U/L"], si: ["90", "U/L"], flag: "Normal" },
      { slug: "total-bilirubin", us: ["0.8", "mg/dL"], si: ["14", "µmol/L"], flag: "Normal" },
      { slug: "albumin", us: ["4.3", "g/dL"], si: ["43", "g/L"], flag: "Normal" },
    ],
  },
  {
    key: "thyroid", system: "thyroid", color: "#8a5cb8",
    markers: [
      { slug: "tsh", us: ["5.2", "mIU/L"], si: ["5.2", "mIU/L"], flag: "High" },
      { slug: "free-t4-ft4", us: ["1.0", "ng/dL"], si: ["13", "pmol/L"], flag: "Normal" },
      { slug: "free-t3-ft3", us: ["2.9", "pg/mL"], si: ["4.5", "pmol/L"], flag: "Normal" },
      { slug: "anti-tpo-antibody", us: ["85", "IU/mL"], si: ["85", "IU/mL"], flag: "High" },
      { slug: "total-cholesterol", us: ["210", "mg/dL"], si: ["5.4", "mmol/L"], flag: "Borderline" },
    ],
  },
  {
    key: "anaemia", system: "blood-haemoglobin", color: "#c0504a",
    markers: [
      { slug: "hemoglobin", us: ["11.2", "g/dL"], si: ["112", "g/L"], flag: "Low" },
      { slug: "ferritin", us: ["12", "ng/mL"], si: ["12", "µg/L"], flag: "Low" },
      { slug: "serum-iron", us: ["45", "µg/dL"], si: ["8.1", "µmol/L"], flag: "Low" },
      { slug: "mcv", us: ["76", "fL"], si: ["76", "fL"], flag: "Low" },
      { slug: "rdw", us: ["16.2", "%"], si: ["16.2", "%"], flag: "High" },
      { slug: "vitamin-b12", us: ["310", "pg/mL"], si: ["229", "pmol/L"], flag: "Normal" },
      { slug: "folate", us: ["9", "ng/mL"], si: ["20", "nmol/L"], flag: "Normal" },
    ],
  },
  {
    key: "bones", system: "bone-calcium", color: "#a8822b",
    markers: [
      { slug: "vitamin-d-25-oh", us: ["18", "ng/mL"], si: ["45", "nmol/L"], flag: "Low" },
      { slug: "calcium", us: ["9.4", "mg/dL"], si: ["2.35", "mmol/L"], flag: "Normal" },
      { slug: "phosphorus", us: ["3.5", "mg/dL"], si: ["1.13", "mmol/L"], flag: "Normal" },
      { slug: "parathyroid-hormone-pth", us: ["72", "pg/mL"], si: ["7.6", "pmol/L"], flag: "High" },
      { slug: "alkaline-phosphatase-alp", us: ["90", "U/L"], si: ["90", "U/L"], flag: "Normal" },
    ],
  },
];
